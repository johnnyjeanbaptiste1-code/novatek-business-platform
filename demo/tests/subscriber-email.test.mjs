import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {subscriberEmailEnabled} from '../worker/subscriber-email.js';
import {customerReplyAddress} from '../worker/customer-reply-address.js';
import {deliveryEndpoint,deliverySchema,processOutbox} from '../worker/message-delivery.js';
const customer='22222222-2222-4222-8222-222222222222',owner='11111111-1111-4111-8111-111111111111';
function fixture(){
 const raw=new DatabaseSync(':memory:');raw.exec(readFileSync(new URL('../drizzle/0002_known_siren.sql',import.meta.url),'utf8'));
 const DB={prepare(sql){return {args:[],bind(...a){this.args=a;return this},async run(){return {meta:{changes:Number(raw.prepare(sql).run(...this.args).changes)}}},async first(){return raw.prepare(sql).get(...this.args)},async all(){return {results:raw.prepare(sql).all(...this.args)}}}},async batch(ss){raw.exec('BEGIN');try{const out=[];for(const s of ss)out.push(await s.run());raw.exec('COMMIT');return out}catch(e){raw.exec('ROLLBACK');throw e}}};
 raw.prepare('INSERT INTO novatek_subscriptions_live(user_id,status,plan,period_end) VALUES (?,?,?,?)').run(customer,'active','starter',Math.floor(Date.now()/1000)+86400);
 raw.exec('CREATE TABLE novatek_workspace(id TEXT PRIMARY KEY,data TEXT)');
 raw.prepare('INSERT INTO novatek_workspace VALUES (?,?)').run('user:'+customer,JSON.stringify({business:'Fictional Business',businessProfile:{email:'office@example.test'}}));
 const sends=[];
 const env={DB,AUTH_MODE:'supabase',SUPABASE_URL:'https://fixture.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fixture',NOVATEK_OWNER_USER_ID:owner,STRIPE_MODE:'live',SUBSCRIBER_EMAIL_ENABLED:'true',SUBSCRIBER_EMAIL_USER_IDS:customer,EMAIL_DELIVERY_ENABLED:'true',EMAIL_FROM:'info@novatekbusinesssolutions.com',OUTBOX_SCHEDULER_ENABLED:'true',SEND_EMAIL:async m=>{sends.push(m);return {id:'provider-'+sends.length}}};
 return {raw,DB,env,sends};
}
const message={requestId:'subscriber-send-test-0001',channel:'Email',consent:true,recipient:'recipient@example.test',subject:'Fictional grocery receipt',body:'A fictional verification receipt; no real sale.'};
test('reply address is tenant scoped and an invalid current address cannot fall back to signup or login',async()=>{
 const f=fixture(),old=fetch;globalThis.fetch=async()=>Response.json({id:customer,email:'login@example.test',email_confirmed_at:'now'});
 try{
  f.raw.exec('CREATE TABLE novatek_profiles(user_id TEXT PRIMARY KEY,data TEXT)');
  f.raw.prepare('INSERT INTO novatek_profiles VALUES (?,?)').run(customer,JSON.stringify({email:'signup@example.test'}));
  assert.equal(await customerReplyAddress(f.DB,owner),'');
  for(const email of ['',null,'bad','a@example.test,b@example.test','ok@example.test\r\nBcc:bad@example.test']){
   f.raw.prepare('UPDATE novatek_workspace SET data=?').run(JSON.stringify({businessProfile:{email}}));
   const response=await deliveryEndpoint(request('send',message),f.env);
   assert.equal(response.status,422);assert.equal((await response.json()).code,'business_reply_email_required');
  }
  assert.equal(f.sends.length,0);assert.equal(f.raw.prepare('SELECT count(*) n FROM novatek_delivery').get().n,0);
  f.raw.exec("UPDATE novatek_workspace SET data='{}'");assert.equal(await customerReplyAddress(f.DB,customer),'signup@example.test');
 }finally{globalThis.fetch=old;f.raw.close()}
});
test('scheduled emails resolve the current saved business email and block if it is cleared',async()=>{
 for(const email of ['new-office@example.test','']){
  const f=fixture(),old=fetch;globalThis.fetch=async()=>Response.json({id:customer,email:'login@example.test',email_confirmed_at:'now'});
  try{
   const result=await(await deliveryEndpoint(request('send',{...message,sendAt:new Date(Date.now()+3600000).toISOString()}),f.env)).json();assert.equal(result.status,'queued');
   f.raw.prepare('UPDATE novatek_workspace SET data=?').run(JSON.stringify({businessProfile:{email}}));f.raw.exec('UPDATE novatek_delivery SET due=0');
   await processOutbox(f.env);
   assert.equal(f.sends.length,email?1:0);if(email)assert.equal(f.sends[0].replyTo,email);
   assert.equal(f.raw.prepare('SELECT status FROM novatek_delivery').get().status,email?'accepted':'blocked');
  }finally{globalThis.fetch=old;f.raw.close()}
 }
});
function request(path,body){return new Request('https://example.test/api/messages/'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer fixture',Origin:'https://example.test','Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})})}
test('subscriber email requires explicit rollout account, live active known plan and unexpired period',async()=>{
 const f=fixture();try{
 assert.equal(await subscriberEmailEnabled(f.env,customer),true);
 for(const extra of [{SUBSCRIBER_EMAIL_ENABLED:'false'},{SUBSCRIBER_EMAIL_USER_IDS:''},{STRIPE_MODE:'sandbox'}])assert.equal(await subscriberEmailEnabled({...f.env,...extra},customer),false);
 assert.equal(await subscriberEmailEnabled(f.env,owner),false);
 for(const status of ['past_due','canceled','unpaid','trialing','none']){f.raw.prepare('UPDATE novatek_subscriptions_live SET status=?').run(status);assert.equal(await subscriberEmailEnabled(f.env,customer),false)}
 f.raw.exec("UPDATE novatek_subscriptions_live SET status='active',plan='forged'");assert.equal(await subscriberEmailEnabled(f.env,customer),false);
 f.raw.exec("UPDATE novatek_subscriptions_live SET plan='starter',period_end=1");assert.equal(await subscriberEmailEnabled(f.env,customer),false);
 }finally{f.raw.close()}
});
test('subscriber sends once with production subject while consent, suppression, tenant isolation and shared daily cap apply',async()=>{
 const f=fixture(),old=fetch;let who=customer;globalThis.fetch=async()=>Response.json({id:who,email:'subscriber@example.test',email_confirmed_at:'now'});
 try{
 const config=await(await deliveryEndpoint(request('config'),f.env)).json();assert.equal(config.email,true);assert.equal(config.mode,'subscriber-production');
 assert.equal((await deliveryEndpoint(request('send',{...message,consent:false}),f.env)).status,400);
 const first=await(await deliveryEndpoint(request('send',message),f.env)).json();assert.equal(first.status,'accepted');assert.equal(f.sends[0].subject,message.subject);
 await deliveryEndpoint(request('send',message),f.env);assert.equal(f.sends.length,1);
 assert.equal((await deliveryEndpoint(request('send',{...message,body:'changed'}),f.env)).status,409);
 who=owner;assert.equal((await deliveryEndpoint(request('status?id='+first.id),f.env)).status,404);who=customer;
 f.raw.prepare('INSERT INTO novatek_email_suppression VALUES (?,?)').run('blocked@example.test','complained');
 assert.equal((await(await deliveryEndpoint(request('send',{...message,requestId:'subscriber-blocked-001',recipient:'blocked@example.test'}),f.env)).json()).status,'blocked');
 f.raw.exec('UPDATE novatek_delivery_budget SET used=20');assert.equal((await deliveryEndpoint(request('send',{...message,requestId:'subscriber-capped-001'}),f.env)).status,429);assert.equal(f.sends.length,1);
 }finally{globalThis.fetch=old;f.raw.close()}
});
test('a subscription cancellation or rollout removal before scheduled dispatch blocks sending',async()=>{
 for(const change of ['cancel','rollout']){
 const f=fixture(),old=fetch;globalThis.fetch=async()=>Response.json({id:customer,email:'subscriber@example.test',email_confirmed_at:'now'});
 try{
 const result=await(await deliveryEndpoint(request('send',{...message,sendAt:new Date(Date.now()+3600000).toISOString()}),f.env)).json();assert.equal(result.status,'queued');
 f.raw.exec('UPDATE novatek_delivery SET due=0');
 if(change==='cancel')f.raw.exec("UPDATE novatek_subscriptions_live SET status='canceled'");else f.env.SUBSCRIBER_EMAIL_USER_IDS='';
 await processOutbox(f.env);assert.equal(f.sends.length,0);assert.equal(f.raw.prepare('SELECT status FROM novatek_delivery').get().status,'blocked');
 }finally{globalThis.fetch=old;f.raw.close()}
 }
});
test('enabling subscriber email does not release historical or forged ordinary queues',async()=>{
 const f=fixture();try{await deliverySchema(f.DB);
 f.raw.prepare("INSERT INTO novatek_delivery(id,user_id,fingerprint,recipient,subject,body,status,due,created) VALUES ('historical',?,'x','recipient@example.test','old','old','queued',0,0)").run(customer);
 await processOutbox(f.env);assert.equal(f.sends.length,0);assert.equal(f.raw.prepare('SELECT status FROM novatek_delivery').get().status,'blocked');
 }finally{f.raw.close()}
});
test('hosted customer mail uses the saved business reply address, ignoring login and request overrides',async()=>{
 const f=fixture(),old=fetch,sent=[];delete f.env.SEND_EMAIL;f.env.RESEND_API_KEY='fixture';
 globalThis.fetch=async(url,init)=>{if(String(url).endsWith('/auth/v1/user'))return Response.json({id:customer,email:'subscriber@example.test',email_confirmed_at:'now'});assert.equal(String(url),'https://api.resend.com/emails');sent.push(JSON.parse(init.body));return Response.json({id:'verified-mail'})};
 try{const result=await(await deliveryEndpoint(request('send',{...message,replyTo:'attacker@example.test',user_id:owner}),f.env)).json();assert.equal(result.status,'accepted');assert.equal(sent.length,1);assert.equal(sent[0].reply_to,'office@example.test');assert.equal(sent[0].from,'Fictional Business via NovaTek <info@novatekbusinesssolutions.com>');assert.deepEqual(sent[0].to,['recipient@example.test']);}finally{globalThis.fetch=old;f.raw.close()}
});
