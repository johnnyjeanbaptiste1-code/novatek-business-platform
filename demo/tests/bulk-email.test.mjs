import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {deliveryEndpoint,deliverySchema,processOutbox} from '../worker/message-delivery.js';
import {reviewEmailAudience} from '../dist/email-audience.js';
const owner='00000000-0000-4000-8000-000000000001',other='00000000-0000-4000-8000-000000000002';
function setup(){
 const sql=new DatabaseSync(':memory:');
 const DB={prepare(text){return{args:[],bind(...args){this.args=args;return this},async run(){return {meta:{changes:Number(sql.prepare(text).run(...this.args).changes)}}},async first(){return sql.prepare(text).get(...this.args)},async all(){return {results:sql.prepare(text).all(...this.args)}}}},async batch(items){sql.exec('BEGIN');try{const result=[];for(const item of items)result.push(await item.run());sql.exec('COMMIT');return result}catch(e){sql.exec('ROLLBACK');throw e}}};
 sql.exec('CREATE TABLE novatek_workspace(id TEXT PRIMARY KEY,data TEXT); CREATE TABLE novatek_job_runs(kind TEXT,status TEXT,started INTEGER,finished INTEGER)');
 sql.prepare('INSERT INTO novatek_job_runs VALUES (?,?,?,?)').run('timer','Completed',Date.now(),Date.now());
 const contacts=[{id:'a',name:'Alex',email:'alex@example.test'},{id:'b',name:'Bea',email:'bea@example.test'}];
 const save=()=>sql.prepare('INSERT OR REPLACE INTO novatek_workspace VALUES (?,?)').run('user:'+owner,JSON.stringify({businessProfile:{name:'Fictional business',email:'replies@example.test'},contacts}));save();
 const sent=[];
 const env={COMMUNICATION_PRICING:JSON.stringify({Email:{verified:true,unitMicros:0,currency:'USD'}}),DB,AUTH_MODE:'supabase',SUPABASE_URL:'https://unit-test.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test',NOVATEK_OWNER_USER_ID:owner,OWNER_EMAIL_ENABLED:'true',METERED_OWNER_TEST_ENABLED:'true',EMAIL_DELIVERY_ENABLED:'true',EMAIL_FROM:'info@novatekbusinesssolutions.com',BULK_EMAIL_ENABLED:'true',BACKGROUND_JOBS_ENABLED:'true',OUTBOX_SCHEDULER_ENABLED:'true',SEND_EMAIL:async m=>{sent.push(m);return {id:'provider-'+sent.length}}};
 const payload={requestId:'campaign-request-00001',purpose:'service',consent:true,items:contacts.map(c=>({requestId:'message-request-0000'+c.id,contactId:c.id,recipient:c.email,subject:'Appointment notice',body:'Your requested appointment is confirmed.'}))};
 return {env,sql,contacts,save,sent,payload};
}
function req(path,body,user='owner',origin='https://example.test'){
 return new Request('https://example.test/api/messages/'+path,{method:body?'POST':'GET',headers:{Origin:origin,Authorization:'Bearer '+user,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
}
async function scenario(fn){const old=globalThis.fetch;globalThis.fetch=async(url,opts)=>{assert.ok(url.endsWith('/auth/v1/user'),'No real provider/network calls');return new Response(JSON.stringify({id:opts.headers.Authorization==='Bearer other'?other:owner,email:'owner@example.test',email_confirmed_at:'2026-01-01'}))};try{await fn()}finally{globalThis.fetch=old}}
async function reviewed(s){const r=await deliveryEndpoint(req('campaigns/review',s.payload),s.env);assert.equal(r.status,200);const data=await r.json();assert.equal(data.ready,true,data.reason);return {...s.payload,reviewFingerprint:data.reviewFingerprint}}
test('recipient filtering blocks duplicate opt-outs in either order, fax addresses and malformed addresses',()=>{
 const contacts=[{id:'one',email:'A@example.test'},{id:'two',email:'a@example.test',optOut:true},{id:'fax',email:'9545551212@unityfax.com'},{id:'service',email:'support@unityfax.com'},{id:'bad',email:'a..b@example.test'},{id:'list',email:'a@example.test,b@example.test'}];
 assert.deepEqual(reviewEmailAudience(contacts).recipients.map(c=>c.contact),['service']);assert.deepEqual(reviewEmailAudience([...contacts].reverse()).recipients.map(c=>c.contact),['service']);
});
test('group persists without sending in request; replay reserves once and background delivery isolates recipients',()=>scenario(async()=>{
 const s=setup(),payload=await reviewed(s);const response=await deliveryEndpoint(req('campaigns/enqueue',payload),s.env);assert.equal(response.status,200);const queued=await response.json();assert.equal(queued.messages.length,2);assert.equal(s.sent.length,0);
 assert.equal((await deliveryEndpoint(req('campaigns/enqueue',payload),s.env)).status,200);assert.equal(s.sql.prepare('SELECT used FROM novatek_delivery_budget').get().used,2);
 const changed=structuredClone(payload);changed.items[0].body='Changed';assert.equal((await deliveryEndpoint(req('campaigns/enqueue',changed),s.env)).status,409);
 await processOutbox(s.env);await processOutbox(s.env);await processOutbox(s.env);assert.equal(s.sent.length,2);assert.deepEqual(s.sent.map(m=>m.recipient).sort(),['alex@example.test','bea@example.test']);assert.ok(s.sent.every(m=>m.replyTo==='replies@example.test'));
 const status=await(await deliveryEndpoint(req('campaigns/status?id='+queued.id),s.env)).json();assert.ok(status.messages.every(m=>m.status==='accepted'));assert.equal((await deliveryEndpoint(req('campaigns/status?id='+queued.id,undefined,'other'),s.env)).status,404);
}));
test('allowance changes after review cause all-or-nothing rejection and no partial campaign',()=>scenario(async()=>{
 const s=setup(),payload=await reviewed(s);s.sql.prepare('INSERT INTO novatek_delivery_budget VALUES (?,?)').run(new Date().toISOString().slice(0,10),19);
 assert.equal((await deliveryEndpoint(req('campaigns/enqueue',payload),s.env)).status,429);assert.equal(s.sql.prepare('SELECT count(*) AS n FROM novatek_delivery').get().n,0);assert.equal(s.sql.prepare('SELECT used FROM novatek_delivery_budget').get().used,19);
}));
test('transaction rollback protects the whole group if allowance is consumed at commit time',()=>scenario(async()=>{
 const s=setup(),payload=await reviewed(s),batch=s.env.DB.batch;
 s.env.DB.batch=async items=>{s.sql.prepare('INSERT INTO novatek_delivery_budget VALUES (?,?)').run(new Date().toISOString().slice(0,10),19);return batch(items)};
 assert.equal((await deliveryEndpoint(req('campaigns/enqueue',payload),s.env)).status,429);assert.equal(s.sql.prepare('SELECT count(*) AS n FROM novatek_email_campaigns').get().n,0);assert.equal(s.sql.prepare('SELECT count(*) AS n FROM novatek_delivery').get().n,0);assert.equal(s.sql.prepare('SELECT used FROM novatek_delivery_budget').get().used,19);
}));
test('changed contacts and late opt-outs cannot bypass the saved audience',()=>scenario(async()=>{
 const s=setup(),payload=await reviewed(s);s.contacts[0].email='different@example.test';s.save();assert.equal((await deliveryEndpoint(req('campaigns/enqueue',payload),s.env)).status,409);
 s.contacts[0].email='alex@example.test';s.save();const result=await(await deliveryEndpoint(req('campaigns/enqueue',payload),s.env)).json();s.contacts[0].optOut=true;s.save();await processOutbox(s.env);await processOutbox(s.env);assert.equal(s.sent.length,1);assert.equal(s.sent[0].recipient,'bea@example.test');
 assert.ok((await(await deliveryEndpoint(req('campaigns/status?id='+result.id),s.env)).json()).messages.some(m=>m.status==='blocked'));
}));
test('campaign cancellation is tenant scoped and retains allowance; no delivery after cancellation',()=>scenario(async()=>{
 const s=setup(),payload=await reviewed(s),result=await(await deliveryEndpoint(req('campaigns/enqueue',payload),s.env)).json();
 assert.equal((await deliveryEndpoint(req('campaigns/cancel',{id:result.id},'other'),s.env)).status,404);
 const canceled=await(await deliveryEndpoint(req('campaigns/cancel',{id:result.id}),s.env)).json();assert.ok(canceled.messages.every(m=>m.status==='canceled'));await processOutbox(s.env);assert.equal(s.sent.length,0);assert.equal(s.sql.prepare('SELECT used FROM novatek_delivery_budget').get().used,2);
}));
test('disabled bulk gate, stale scheduler, marketing, suppression and wrong origin fail closed',()=>scenario(async()=>{
 const s=setup();delete s.env.BULK_EMAIL_ENABLED;
 let review=await(await deliveryEndpoint(req('campaigns/review',s.payload),s.env)).json();assert.equal(review.ready,false);assert.match(review.reason,/allowance verification/);assert.equal((await deliveryEndpoint(req('campaigns/enqueue',s.payload),s.env)).status,409);
 s.env.BULK_EMAIL_ENABLED='true';s.sql.exec("UPDATE novatek_job_runs SET finished=0");review=await(await deliveryEndpoint(req('campaigns/review',s.payload),s.env)).json();assert.equal(review.ready,false);assert.match(review.reason,/health check/);
 assert.equal((await(await deliveryEndpoint(req('campaigns/review',{...s.payload,purpose:'marketing'}),s.env)).json()).ready,false);assert.equal((await deliveryEndpoint(req('campaigns/enqueue',s.payload,'owner','https://other.test'),s.env)).status,403);
 await deliverySchema(s.env.DB);s.sql.prepare('INSERT INTO novatek_email_suppression VALUES (?,?)').run('alex@example.test','bounced');review=await(await deliveryEndpoint(req('campaigns/review',s.payload),s.env)).json();assert.equal(review.excluded.length,1);assert.equal(s.sent.length,0);
}));
test('a preexisting individual delivery aborts group storage and rolls back its budget reservation',()=>scenario(async()=>{
 const s=setup(),payload=await reviewed(s),item=s.payload.items[0];
 const single=await deliveryEndpoint(req('send',{...item,channel:'Email',consent:true}),s.env);assert.equal(single.status,200);assert.equal(s.sent.length,1);
 assert.equal((await deliveryEndpoint(req('campaigns/enqueue',payload),s.env)).status,409);assert.equal(s.sql.prepare('SELECT used FROM novatek_delivery_budget').get().used,1);assert.equal(s.sql.prepare('SELECT count(*) AS n FROM novatek_email_campaigns').get().n,0);
}));
