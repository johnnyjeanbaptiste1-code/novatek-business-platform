import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {subscriberEndpoint,orderFields,validSigningDate,subscriberMail} from '../worker/subscriber-onboarding.js';
import {processOutbox} from '../worker/message-delivery.js';
import terms from '../worker/subscriber-terms.json' with {type:'json'};

function fixture(){
 const raw=new DatabaseSync(':memory:');
 const DB={prepare(sql){return {args:[],bind(...args){this.args=args;return this},async run(){return {meta:{changes:Number(raw.prepare(sql).run(...this.args).changes)}}},async first(){return raw.prepare(sql).get(...this.args)},async all(){return {results:raw.prepare(sql).all(...this.args)}}}},async batch(statements){raw.exec('BEGIN');try{const results=[];for(const s of statements)results.push(await s.run());raw.exec('COMMIT');return results}catch(e){raw.exec('ROLLBACK');throw e}}};
 const owner='11111111-1111-4111-8111-111111111111',recipient='22222222-2222-4222-8222-222222222222';
 const env={DB,AUTH_MODE:'supabase',SUPABASE_URL:'https://example.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test',NOVATEK_OWNER_USER_ID:owner,OWNER_EMAIL_ENABLED:'true',METERED_OWNER_TEST_ENABLED:'true',EMAIL_DELIVERY_ENABLED:'true',EMAIL_FROM:'info@novatekbusinesssolutions.com',SEND_EMAIL:async mail=>{sent.push(mail);return {id:'provider-'+sent.length}}};
 let actor={id:owner,email:'owner@example.test'},aal='aal2';const sent=[];
 const previous=globalThis.fetch;globalThis.fetch=async()=>new Response(JSON.stringify({...actor,email_confirmed_at:'2026-10-03'}));
 const call=(path='',body,origin='https://novatek.test')=>subscriberEndpoint(new Request('https://novatek.test/api/subscriber-onboarding'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer e30.'+Buffer.from(JSON.stringify({aal})).toString('base64url')+'.sig',Origin:origin,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})}),env);
 const order=Object.fromEntries(Object.keys(orderFields).map(k=>[k,'Reviewed fictional test details — no real customer data']));Object.assign(order,{business:'Fictional Grocery QA',signer:'Test Subscriber',title:'Owner',recipient:'subscriber@example.test',start:new Date().toISOString().slice(0,10)});
 const body={id:'subscriber-test-package-10001',order,terms:terms.text,reviewed:true,commitments:true};
 return {raw,env,sent,call,body,asRecipient(){actor={id:recipient,email:order.recipient};aal='aal1'},asOther(){actor={id:'33333333-3333-4333-8333-333333333333',email:'other@example.test'}},asOwner(assurance='aal2'){actor={id:owner,email:'owner@example.test'};aal=assurance},close(){globalThis.fetch=previous;raw.close()}};
}
test('subscriber package requires owner MFA, completed order and approval, and blocks cross-tenant access',async()=>{const f=fixture();try{
 f.asOwner('aal1');assert.equal((await f.call('/prepare',f.body)).status,403);f.asOwner();
 assert.equal((await f.call('/prepare',{...f.body,commitments:false})).status,400);
 assert.equal((await f.call('/prepare',{...f.body,order:{...f.body.order,providers:''}})).status,400);
 assert.equal((await f.call('/prepare',f.body,'https://attacker.test')).status,403);
 f.asRecipient();assert.equal((await f.call('/prepare',f.body)).status,403);f.asOwner();
 assert.equal((await f.call('/prepare',f.body)).status,200);
 assert.equal((await f.call('/prepare',{...f.body,terms:f.body.terms+' different'})).status,409);
 f.asOther();assert.equal((await f.call('?id='+f.body.id)).status,404);assert.equal((await (await f.call()).json()).records.length,0);
 f.asRecipient();const p=await (await f.call('?id='+f.body.id)).json();assert.equal(p.canSign,true);assert.match(p.document,/not a law firm/);assert.equal((await (await f.call()).json()).records.length,1);
 }finally{f.close()}});
test('signature saves consent, entered date and server time, preserves exact text and sends receipt once',async()=>{const f=fixture();try{
 const p=await (await f.call('/prepare',f.body)).json();await f.call('/email?id='+p.id,{confirm:true});await f.call('/email?id='+p.id,{confirm:true});assert.equal(f.sent.length,1);assert.match(f.sent[0].body,/Johnny Jean-Baptiste, MBA/);
 f.asRecipient();const data={hash:p.hash,name:'Test Subscriber',title:'Owner',date:new Date().toISOString().slice(0,10),consent:true,intent:true,privacy:true};
 assert.equal((await f.call('/sign?id='+p.id,{...data,consent:false})).status,400);
 assert.equal((await f.call('/sign?id='+p.id,{...data,name:'Wrong Person'})).status,400);
 assert.equal((await f.call('/sign?id='+p.id,{...data,date:'2020-01-01'})).status,400);
 assert.equal((await f.call('/sign?id='+p.id,{...data,hash:'tampered'})).status,400);
 assert.equal((await f.call('/sign?id='+p.id,data)).status,200);assert.equal((await f.call('/sign?id='+p.id,data)).status,200);assert.equal(f.sent.length,2);
 const row=await (await f.call('?id='+p.id)).json();assert.equal(row.status,'Signed');assert.equal(row.signing_date,data.date);assert.ok(Date.now()-Date.parse(row.signed_at)<10000);assert.equal(row.hash,p.hash);assert.equal(JSON.parse(row.consent).paymentAuthorized,false);assert.match(row.consent,/Electronic signing is voluntary/);assert.equal(row.canSign,false);
 f.asOwner();assert.equal((await f.call('/revoke?id='+p.id,{})).status,409);assert.equal((await f.call('/prepare',{...f.body,terms:f.body.terms+' change'})).status,409);
 }finally{f.close()}});
test('revoked or expired packages cannot be signed or emailed',async()=>{const f=fixture();try{
 const p=await (await f.call('/prepare',f.body)).json();assert.equal((await f.call('/revoke?id='+p.id,{})).status,200);f.asRecipient();const signature={hash:p.hash,name:'Test Subscriber',title:'Owner',date:new Date().toISOString().slice(0,10),consent:true,intent:true,privacy:true};assert.equal((await f.call('/sign?id='+p.id,signature)).status,409);
 f.asOwner();assert.equal((await f.call('/email?id='+p.id,{confirm:true})).status,409);f.raw.prepare("UPDATE novatek_subscriber_packages SET status='Awaiting signature',expires='2020-01-01' WHERE id=?").run(p.id);f.asRecipient();assert.equal((await f.call('/sign?id='+p.id,signature)).status,409);assert.equal(f.sent.length,0);
 }finally{f.close()}});
test('email disabled or suppressed never falsifies signature success or bypasses policy',async()=>{const f=fixture();try{
 const p=await (await f.call('/prepare',f.body)).json();f.env.OWNER_EMAIL_ENABLED='false';assert.equal((await (await f.call('/email?id='+p.id,{confirm:true})).json()).mail.status,'not_sent');f.asRecipient();assert.equal((await f.call('/sign?id='+p.id,{hash:p.hash,name:'Test Subscriber',title:'Owner',date:new Date().toISOString().slice(0,10),consent:true,intent:true,privacy:true})).status,200);assert.equal(f.sent.length,0);
 f.asOwner();f.env.OWNER_EMAIL_ENABLED='true';f.raw.prepare('INSERT INTO novatek_email_suppression(recipient,reason) VALUES (?,?)').run(f.body.order.recipient,'optout');assert.equal((await (await f.call('/email?id='+p.id,{confirm:true})).json()).mail.status,'blocked');assert.equal(f.sent.length,0);
 }finally{f.close()}});
test('date checks handle time zones and invalid dates without allowing backdating',()=>{const now=Date.parse('2026-10-03T00:30:00Z');assert.equal(validSigningDate('2026-10-02',now),true);assert.equal(validSigningDate('2026-10-03',now),true);assert.equal(validSigningDate('2026-02-30',now),false);assert.equal(validSigningDate('2026-10-06',now),false)});
test('provider sees Johnny sender and agreement content does not borrow a tenant logo',async()=>{const f=fixture();try{
 const p=await (await f.call('/prepare',f.body)).json();let payload;delete f.env.SEND_EMAIL;f.env.RESEND_API_KEY='test-fake';const authFetch=globalThis.fetch;globalThis.fetch=async(url,options)=>{if(String(url)==='https://api.resend.com/emails'){payload=JSON.parse(options.body);return new Response(JSON.stringify({id:'test-provider-id'}));}return authFetch(url,options);};
 assert.equal((await f.call('/email?id='+p.id,{confirm:true})).status,200);assert.equal(payload.from,'Johnny Jean-Baptiste | NovaTek <info@novatekbusinesssolutions.com>');assert.equal(payload.reply_to,'info@novatekbusinesssolutions.com');assert.match(payload.text,/Founder & CEO/);assert.equal(payload.html,undefined);
 }finally{f.close()}});

test('profile picker is owner MFA only, minimizes data and isolates live billing',async()=>{const f=fixture();try{
 f.raw.exec('CREATE TABLE novatek_profiles(user_id TEXT PRIMARY KEY,data TEXT,accepted_at TEXT); CREATE TABLE novatek_subscriptions_live(user_id TEXT,status TEXT,plan TEXT,cycle TEXT,period_end INTEGER,cancel_at_end INTEGER); CREATE TABLE novatek_billing_contacts_live(user_id TEXT,email TEXT);');
 const uid='22222222-2222-4222-8222-222222222222';
 f.raw.prepare('INSERT INTO novatek_profiles VALUES (?,?,?)').run(uid,JSON.stringify({business:'Fictional Grocery',user:'Alex Sample',email:'business@example.test',industry:'Food & beverage',category:'Packaged products',billingLine1:'123 Example St',billingCity:'Test City',taxId:'DO-NOT-EXPOSE'}),'2026-10-03');
 f.raw.prepare('INSERT INTO novatek_subscriptions_live VALUES (?,?,?,?,?,?)').run(uid,'active','business','year',2000000000,0);
 f.raw.prepare('INSERT INTO novatek_billing_contacts_live VALUES (?,?)').run(uid,'verified@example.test');f.env.STRIPE_MODE='live';
 f.asRecipient();assert.equal((await f.call('?picker=1')).status,403);assert.equal((await f.call('?profile='+uid)).status,403);f.asOwner('aal1');assert.equal((await f.call('?picker=1')).status,403);f.asOwner();
 const list=await (await f.call('?picker=1&search=Grocery')).json();assert.equal(list.businesses.length,1);assert.ok(!JSON.stringify(list).includes('DO-NOT-EXPOSE'));assert.ok(!list.prices.some(p=>p.private));
 const detail=await (await f.call('?profile='+uid)).json();assert.equal(detail.order.recipient,'verified@example.test');assert.equal(detail.subscription.plan,'business');assert.equal(detail.order.address,'123 Example St, Test City');assert.ok(!JSON.stringify(detail).includes('DO-NOT-EXPOSE'));assert.equal(detail.prices.length,8);
 assert.equal((await (await f.call('?picker=1&search=%25')).json()).businesses.length,0);assert.equal((await f.call('?profile=absent')).status,404);
 }finally{f.close()}});

test('prefill keeps a private price confined to its business and never guesses between offers',async()=>{
 const {subscriberPlanChoices}=await import('../worker/subscriber-picker.js');const {planDraft,suggestedPrice}=await import('../dist/subscriber-prefill.js');
 const own=subscriberPlanChoices({STRIPE_MODE:'live'},'e147d871-5e67-491a-b0db-77d407fd311b'),other=subscriberPlanChoices({STRIPE_MODE:'live'},'other');
 assert.equal(own.length,9);assert.equal(other.length,8);const offer=own.find(p=>p.private);assert.equal(offer.amount,500);assert.equal(offer.interval,'year');
 assert.equal(suggestedPrice(own,{status:'active',plan:'business',cycle:'year'}),null);
 const selected=suggestedPrice(other,{status:'active',plan:'business',cycle:'year'});assert.equal(selected.amount,139000);
 const draft=planDraft(offer,{storage:20,contacts:25000,ai:1500},{plan:'business',cycle:'year',period_end:2000000000,cancel_at_end:1});assert.match(draft.fees,/\$5.00 USD per year/);assert.match(draft.plan,/5 named users/);assert.match(draft.renewal,/Cancellation is scheduled/);assert.match(draft.limits,/20 GB/);
 assert.equal(suggestedPrice(other,{status:'canceled',plan:'business',cycle:'year'}),null);
});
