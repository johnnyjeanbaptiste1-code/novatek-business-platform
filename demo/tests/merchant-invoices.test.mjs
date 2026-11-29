import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {merchantInvoiceEndpoint,merchantInvoiceSchema,projectMerchantPayments,guardMerchantInvoiceEdits} from '../worker/merchant-invoices.js';
import application from '../worker/index.js';
import Stripe from 'stripe';
const owner='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',other='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',origin='https://demo.novatekbusinesssolutions.com';
async function fixture(fn){
 const raw=new DatabaseSync(':memory:'),oldFetch=global.fetch;let actor=owner,aal='aal2',creates=0,uncertain=false,capability='active',signature=true;
 const DB={prepare(q){return {args:[],bind(...args){this.args=args;return this},async run(){return{meta:{changes:Number(raw.prepare(q).run(...this.args).changes)}}},async first(){return raw.prepare(q).get(...this.args)},async all(){return{results:raw.prepare(q).all(...this.args)}}}}};
 await merchantInvoiceSchema(DB);
 raw.exec('CREATE TABLE novatek_workspace(id TEXT PRIMARY KEY,revision INTEGER,data TEXT,updated_at TEXT)');
 const data={business:'Fictional only',businessProfile:{currency:'USD',timeZone:'America/New_York'},contacts:[{id:'c1',name:'Fictional Client',email:'client@example.test'}],invoices:[{id:'INV-1',contact:'c1',status:'Sent',tax:0,discount:0,lines:[{name:'Fictional service',qty:2,price:50}]}],payments:[{id:'PAY-1',invoice:'INV-1',amount:25,status:'Recorded',date:'2026-01-01'}]};
 raw.prepare('INSERT INTO novatek_workspace VALUES(?,1,?,?)').run('user:'+owner,JSON.stringify(data),new Date().toISOString());
 raw.prepare('INSERT INTO novatek_merchant_connections VALUES(?,?,?,?,?,?,?)').run(owner,'acct_merchant','sandbox','Fictional only','ready',0,0);
 const env={DB,AUTH_MODE:'supabase',SUPABASE_URL:'https://fixture.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fixture',STRIPE_MODE:'sandbox',STRIPE_ACCOUNT_ID:'acct_platform',STRIPE_RESTRICTED_KEY:'rk_test_fixture',STRIPE_CONNECT_CLIENT_ID:'ca_fixture',STRIPE_CONNECT_ORIGIN:origin,STRIPE_CONNECT_ENABLED:'true',STRIPE_MERCHANT_KEY:'rk_test_merchant',STRIPE_CONNECT_WEBHOOK_SECRET:'whsec_fixture',MERCHANT_COLLECTION_ENABLED:'true',MERCHANT_COLLECTION_USER_IDS:owner,NOVATEK_OWNER_USER_ID:owner};
 global.fetch=async()=>Response.json({id:actor,email:'owner@example.test',email_confirmed_at:'now'});
 const sessions=new Map(),keys=new Map(),requests=[];
 const stripe={accounts:{retrieve:async id=>({id,charges_enabled:true,capabilities:{card_payments:capability}})},checkout:{sessions:{
  create:async(p,o)=>{requests.push({p,o});assert.equal(o.stripeAccount,'acct_merchant');let s=keys.get(o.idempotencyKey);if(!s){creates++;s={id:'cs_test_'+creates,mode:p.mode,livemode:false,currency:p.line_items[0].price_data.currency,amount_total:p.line_items[0].price_data.unit_amount,metadata:p.metadata,status:'open',payment_status:'unpaid',url:'https://checkout.stripe.com/c/pay/cs_test_'+creates};sessions.set(s.id,s);keys.set(o.idempotencyKey,s)}if(uncertain){uncertain=false;throw Error('Network response lost')}return s},
  retrieve:async(id,p,o)=>{assert.equal(o.stripeAccount,'acct_merchant');return sessions.get(id)},
  expire:async(id,p,o)=>{assert.equal(o.stripeAccount,'acct_merchant');sessions.get(id).status='expired'}
 }},webhooks:{constructEventAsync:async raw=>{if(!signature)throw Error('bad signature');return JSON.parse(raw)}}};
 const call=(path,body={invoice:'INV-1',reviewed:true},headers={})=>merchantInvoiceEndpoint(new Request(origin+'/api/merchant-invoices/'+path,{method:'POST',headers:{Authorization:'Bearer e30.'+Buffer.from(JSON.stringify({aal})).toString('base64url')+'.x',Origin:origin,'Content-Type':'application/json',...headers},body:JSON.stringify(body)}),env,{stripe});
 const event=(type='checkout.session.completed',account='acct_merchant',livemode=false)=>call('webhook',{id:'evt_fixture',type,account,livemode,data:{object:{id:'cs_test_1'}}});
 try{await fn({raw,DB,env,data,call,event,sessions,requests,stripe,actor:x=>actor=x,aal:x=>aal=x,capability:x=>capability=x,uncertain:()=>uncertain=true,signature:x=>signature=x,get creates(){return creates}})}finally{global.fetch=oldFetch;raw.close()}
}
test('invoice checkout charges only connected merchant and derives remaining balance on server',()=>fixture(async f=>{
 const r=await f.call('checkout',{invoice:'INV-1',reviewed:true,amount:1,account:'acct_attacker'});assert.equal(r.status,200);
 assert.equal(f.requests[0].p.line_items[0].price_data.unit_amount,7500);assert.equal(f.requests[0].o.stripeAccount,'acct_merchant');
 assert.equal(f.requests[0].p.payment_intent_data.application_fee_amount,undefined);assert.equal(f.requests[0].p.payment_method_types,undefined);
 assert.equal((await f.call('checkout')).status,200);assert.equal(f.creates,1);
}));
test('lost checkout response retries the same idempotency key without creating a second payment page',()=>fixture(async f=>{
 f.uncertain();assert.equal((await f.call('checkout')).status,503);assert.equal((await f.call('checkout')).status,200);assert.equal(f.creates,1);assert.equal(f.requests[0].o.idempotencyKey,f.requests[1].o.idempotencyKey);
}));

test('OAuth account identity and charge readiness are checked before checkout is reserved',()=>fixture(async f=>{
 for(const account of [
  {id:'acct_other',charges_enabled:true,capabilities:{card_payments:'active'}},
  {id:'acct_merchant',charges_enabled:false,capabilities:{card_payments:'active'}},
  {id:'acct_merchant',charges_enabled:true,capabilities:{}},
 ]){
  f.stripe.accounts.retrieve=async id=>{assert.equal(id,'acct_merchant');return account};
  assert.equal((await f.call('checkout')).status,409);
  assert.equal(f.creates,0);
  assert.equal(f.raw.prepare('SELECT count(*) AS n FROM novatek_merchant_checkouts').get().n,0);
 }
}));
test('MFA, tenant ownership, origin, rollout, webhook setup and capabilities fail closed',()=>fixture(async f=>{
 f.aal('aal1');assert.equal((await f.call('checkout')).status,403);f.aal('aal2');
 assert.equal((await f.call('checkout',undefined,{Origin:'https://evil.test'})).status,403);
 f.env.MERCHANT_COLLECTION_ENABLED='false';assert.equal((await f.call('checkout')).status,503);f.env.MERCHANT_COLLECTION_ENABLED='true';
 f.env.STRIPE_CONNECT_WEBHOOK_SECRET='';assert.equal((await f.call('checkout')).status,503);f.env.STRIPE_CONNECT_WEBHOOK_SECRET='whsec_fixture';
 f.actor(other);assert.equal((await f.call('checkout')).status,503);f.actor(owner);
 f.capability('pending');assert.equal((await f.call('checkout')).status,409);assert.equal(f.creates,0);
}));
test('webhooks verify signature, event account and environment before trusting payment confirmation',()=>fixture(async f=>{
 await f.call('checkout');Object.assign(f.sessions.get('cs_test_1'),{payment_status:'paid',status:'complete',payment_intent:'pi_fixture'});
 f.signature(false);assert.equal((await f.event()).status,400);f.signature(true);
 assert.equal((await(await f.event(undefined,'acct_attacker')).json()).ignored,true);
 assert.equal((await(await f.event(undefined,'acct_merchant',true)).json()).ignored,true);
 assert.equal((await projectMerchantPayments(f.DB,owner,f.data)).payments.length,1);
 assert.equal((await f.event()).status,200);assert.equal((await f.event('checkout.session.async_payment_succeeded')).status,200);
 const projected=await projectMerchantPayments(f.DB,owner,f.data);assert.equal(projected.payments.length,2);assert.equal(projected.payments[1].amount,75);assert.equal(projected.payments[1].source,'stripe-verified');
 assert.equal((await projectMerchantPayments(f.DB,other,f.data)).payments.length,1);
}));
test('delayed payments stay uncredited until paid and cannot open another checkout',()=>fixture(async f=>{
 await f.call('checkout');f.sessions.get('cs_test_1').status='complete';await f.event();
 assert.equal((await projectMerchantPayments(f.DB,owner,f.data)).payments.length,1);assert.equal((await f.call('checkout')).status,409);
 Object.assign(f.sessions.get('cs_test_1'),{payment_status:'paid',payment_intent:'pi_delayed'});await f.event('checkout.session.async_payment_succeeded');
 assert.equal((await projectMerchantPayments(f.DB,owner,f.data)).payments.length,2);
}));
test('altered Stripe amounts cannot mark an invoice paid',()=>fixture(async f=>{
 await f.call('checkout');Object.assign(f.sessions.get('cs_test_1'),{payment_status:'paid',payment_intent:'pi_wrong',amount_total:1});
 assert.equal((await f.event()).status,503);assert.equal((await projectMerchantPayments(f.DB,owner,f.data)).payments.length,1);
}));
test('active checkout blocks invoice edits and manual double collection until expired at Stripe',()=>fixture(async f=>{
 await f.call('checkout');const changed=structuredClone(f.data);changed.invoices[0].lines[0].price=1;
 await assert.rejects(()=>guardMerchantInvoiceEdits(f.DB,owner,f.data,changed),/active or unsettled/);
 const manual=structuredClone(f.data);manual.payments.push({id:'manual',invoice:'INV-1',amount:75});await assert.rejects(()=>guardMerchantInvoiceEdits(f.DB,owner,f.data,manual),/active or unsettled/);
 assert.equal((await f.call('cancel')).status,200);await guardMerchantInvoiceEdits(f.DB,owner,f.data,changed);
}));
test('confirmed ledger entries survive offline deletion and cannot be forged by browser records',()=>fixture(async f=>{
 await f.call('checkout');Object.assign(f.sessions.get('cs_test_1'),{payment_status:'paid',status:'complete',payment_intent:'pi_fixture'});await f.event();
 const data=structuredClone(f.data);data.payments=[{id:'STRIPE-forged',source:'stripe-verified',amount:999,invoice:'INV-1'}];
 const projected=await projectMerchantPayments(f.DB,owner,data);assert.equal(projected.payments.length,1);assert.equal(projected.payments[0].amount,75);
 f.env.MERCHANT_COLLECTION_ENABLED='false';assert.equal((await f.event()).status,200);
}));
test('currency and impossible invoice amounts cannot reach Stripe checkout',()=>fixture(async f=>{
 f.data.businessProfile.currency='JPY';f.raw.prepare('UPDATE novatek_workspace SET data=?').run(JSON.stringify(f.data));assert.equal((await f.call('checkout')).status,409);assert.equal(f.creates,0);
}));
test('real sync endpoint refuses active invoice edits, preserves verified payments and rejects stale devices',()=>fixture(async f=>{
 const call=body=>application.fetch(new Request(origin+'/api/sync',{method:body?'PUT':'GET',headers:{Authorization:'Bearer e30.'+Buffer.from(JSON.stringify({aal:'aal2'})).toString('base64url')+'.x',Origin:origin,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined}),f.env);
 await f.call('checkout');const changed=structuredClone(f.data);changed.invoices[0].lines[0].price=1;
 let r=await call({revision:1,data:changed});assert.equal(r.status,409);assert.equal((await r.json()).code,'merchant_invoice_locked');
 Object.assign(f.sessions.get('cs_test_1'),{payment_status:'paid',status:'complete',payment_intent:'pi_sync'});assert.equal((await f.event()).status,200);
 r=await call({revision:1,data:f.data});assert.equal(r.status,409);const cloud=await r.json();assert.equal(cloud.data.payments.length,2);
 const remove=structuredClone(cloud.data);remove.payments=remove.payments.filter(p=>p.source!=='stripe-verified');
 r=await call({revision:cloud.revision,data:remove});assert.equal(r.status,200);assert.equal((await r.json()).data.payments.length,2);
 assert.equal((await(await call()).json()).data.payments.length,2);
}));
test('a verified terminal asynchronous failure releases the invoice but does not credit money',()=>fixture(async f=>{
 await f.call('checkout');Object.assign(f.sessions.get('cs_test_1'),{status:'complete',payment_status:'unpaid',payment_intent:'pi_failure'});
 f.stripe.paymentIntents={retrieve:async()=>({status:'requires_payment_method'})};
 assert.equal((await f.event('checkout.session.async_payment_failed')).status,200);
 assert.equal(f.raw.prepare('SELECT status FROM novatek_merchant_checkouts').get().status,'failed');
 assert.equal((await projectMerchantPayments(f.DB,owner,f.data)).payments.length,1);
}));
test('Stripe SDK accepts the exact signed payload and rejects tampered webhook bytes',()=>fixture(async f=>{
 const sdk=new Stripe('rk_test_fixture'),payload=JSON.stringify({id:'evt_signed',type:'unhandled.fixture',livemode:false,account:'acct_merchant',data:{object:{}}});
 const header=sdk.webhooks.generateTestHeaderString({payload,secret:f.env.STRIPE_CONNECT_WEBHOOK_SECRET});
 f.stripe.webhooks=sdk.webhooks;
 const invoke=body=>merchantInvoiceEndpoint(new Request(origin+'/api/merchant-invoices/webhook',{method:'POST',headers:{'stripe-signature':header},body}),f.env,{stripe:f.stripe});
 assert.equal((await invoke(payload)).status,200);assert.equal((await invoke(payload+' ')).status,400);
}));

async function adjustmentFixture(f,paid=true){
 await f.call('checkout');Object.assign(f.sessions.get('cs_test_1'),{payment_status:'paid',status:'complete',payment_intent:'pi_adjustment'});
 if(paid)await f.event();
 const charge={id:'ch_adjustment',payment_intent:'pi_adjustment',amount:7500,currency:'usd',livemode:false,paid:true,disputed:false};
 const refunds=[{id:'re_partial',charge:charge.id,amount:2500,currency:'usd',status:'succeeded',created:1}];
 let dispute={id:'dp_fixture',charge:charge.id,amount:7500,currency:'usd',livemode:false,status:'needs_response'};
 f.stripe.charges={retrieve:async(i,p,o)=>{assert.equal(o.stripeAccount,'acct_merchant');return charge}};
 f.stripe.refunds={list:async(p,o)=>{assert.equal(o.stripeAccount,'acct_merchant');return {data:refunds,has_more:false}}};
 f.stripe.disputes={retrieve:async(i,p,o)=>{assert.equal(o.stripeAccount,'acct_merchant');return dispute}};
 f.stripe.paymentIntents={retrieve:async()=>({id:'pi_adjustment',livemode:false,metadata:f.sessions.get('cs_test_1').metadata})};
 const send=(type='refund.updated',more={})=>f.call('webhook',{id:'evt_adjustment',account:'acct_merchant',livemode:false,type,data:{object:{id:type.startsWith('charge.dispute.')?'dp_fixture':type==='charge.refunded'?'ch_adjustment':'re_partial',charge:'ch_adjustment'}},...more});
 return {charge,refunds,dispute,send};
}
test('partial refunds preserve original receipt, hold collection, survive duplicate events and offline tampering',()=>fixture(async f=>{
 const a=await adjustmentFixture(f);assert.equal((await a.send()).status,200);assert.equal((await a.send()).status,200);
 const projected=await projectMerchantPayments(f.DB,owner,f.data),p=projected.payments.at(-1);
 assert.equal(p.amount,75);assert.equal(p.providerReview.refundedCents,2500);assert.equal(p.providerReview.required,true);assert.equal(projected.payments.length,2);
 assert.equal((await f.call('checkout')).status,409);
 const changed=structuredClone(projected);changed.invoices[0].lines[0].price=1;await assert.rejects(()=>guardMerchantInvoiceEdits(f.DB,owner,projected,changed));
 p.providerReview.refundedCents=0;assert.equal((await projectMerchantPayments(f.DB,owner,projected)).payments.at(-1).providerReview.refundedCents,2500);
 assert.equal((await f.event()).status,200);assert.equal((await projectMerchantPayments(f.DB,owner,f.data)).payments.at(-1).providerReview.refundedCents,2500);
}));
test('refund event arriving before checkout completion recovers confirmed receipt on correct account',()=>fixture(async f=>{
 const a=await adjustmentFixture(f,false);assert.equal((await a.send('charge.refunded')).status,200);const p=(await projectMerchantPayments(f.DB,owner,f.data)).payments.at(-1);assert.equal(p.amount,75);assert.equal(p.providerReview.refundedCents,2500);
}));
test('failed and pending refunds are visible but not counted as successful refunds',()=>fixture(async f=>{
 const a=await adjustmentFixture(f);a.refunds[0].status='pending';await a.send();assert.equal((await projectMerchantPayments(f.DB,owner,f.data)).payments.at(-1).providerReview.refundedCents,0);
 a.refunds[0].status='failed';await a.send('refund.failed');const p=(await projectMerchantPayments(f.DB,owner,f.data)).payments.at(-1);assert.equal(p.providerReview.refundedCents,0);assert.equal(p.providerReview.refunds[0].status,'failed');
}));
test('dispute events retrieve current provider status even when stale webhook arrives late',()=>fixture(async f=>{
 const a=await adjustmentFixture(f);a.charge.disputed=true;await a.send('charge.dispute.created');a.dispute.status='won';await a.send('charge.dispute.closed');await a.send('charge.dispute.created');
 assert.equal((await projectMerchantPayments(f.DB,owner,f.data)).payments.at(-1).providerReview.disputes.dp_fixture.status,'won');
}));
test('wrong account, mode, amount and unverified refund data cannot alter the receipt',()=>fixture(async f=>{
 const a=await adjustmentFixture(f);assert.equal((await(await a.send(undefined,{livemode:true})).json()).ignored,true);
 a.charge.amount=1;assert.equal((await a.send()).status,503);assert.equal((await projectMerchantPayments(f.DB,owner,f.data)).payments.at(-1).providerReview,undefined);
 a.charge.amount=7500;a.refunds[0].amount=8000;assert.equal((await a.send()).status,503);
}));
