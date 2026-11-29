import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import Stripe from 'stripe';
import {billingCatalog,billingDatabase,billingConfigurationReady,billingConnectionReady,checkoutAttemptKey} from '../worker/billing-environment.js';
import {billingSchema,environmentSubscription,reconcileSubscription} from '../worker/subscriptions.js';
import {stripeEndpoint,checkoutParams,verifyLiveCheckout} from '../worker/stripe-checkout.js';
import catalog from '../worker/stripe-live-prices.json' with {type:'json'};
const key='rk_live_'+'0'.repeat(24);
const settings={STRIPE_MODE:'live',STRIPE_ACCOUNT_ID:catalog.account,STRIPE_RESTRICTED_KEY:key,STRIPE_WEBHOOK_SECRET:'whsec_fixture_only',STRIPE_PORTAL_CONFIGURATION:'bpc_fixture',LIVE_BILLING_ENABLED:'true'};
function database(){
 const raw=new DatabaseSync(':memory:');
 raw.exec(readFileSync(new URL('../drizzle/0002_known_siren.sql',import.meta.url),'utf8'));
 return {raw,prepare(sql){return {
  args:[],bind(...a){this.args=a;return this},
  async first(){return raw.prepare(sql).get(...this.args)},
  async all(){return {results:raw.prepare(sql).all(...this.args)}},
  async run(){return {meta:{changes:Number(raw.prepare(sql).run(...this.args).changes)}}}
 }}};
}
test('live billing requires matching mode, account, restricted key, webhook, portal and explicit activation',()=>{
 assert.equal(billingConfigurationReady(settings),true);
 for(const override of [{STRIPE_MODE:'typo'},{STRIPE_ACCOUNT_ID:'other'},{STRIPE_RESTRICTED_KEY:'rk_test_wrong'},{STRIPE_RESTRICTED_KEY:'sk_live_wrong'},{STRIPE_WEBHOOK_SECRET:''},{STRIPE_PORTAL_CONFIGURATION:''},{LIVE_BILLING_ENABLED:'false'}])assert.equal(billingConfigurationReady({...settings,...override}),false);
 assert.equal(billingConnectionReady({...settings,LIVE_BILLING_ENABLED:'false'}),true,'pausing new purchases must not pause cancellation or event processing');
 assert.throws(()=>billingCatalog({STRIPE_MODE:'typo'}));
});
test('same user has independent live and sandbox subscriptions, locks and notifications',async()=>{
 const DB=database();await billingSchema(DB);const live=billingDatabase(DB,settings);assert.equal(billingDatabase(live,settings),live);
 await DB.prepare("INSERT INTO novatek_subscriptions(user_id,customer_id,status,plan,period_end) VALUES ('u','cus_test','active','team',2000000000)").run();
 assert.equal((await environmentSubscription({DB,STRIPE_MODE:'sandbox'},'u')).active,true);
 assert.equal((await environmentSubscription({DB,...settings},'u')).active,false);
 await live.prepare("INSERT INTO novatek_subscriptions(user_id,customer_id) VALUES ('u','cus_live')").run();
 const sub={id:'sub_live',customer:'cus_live',livemode:true,metadata:{application:'novatek_business_management',novatek_user:'u'},status:'active',items:{data:[{quantity:1,price:{id:catalog.prices[0].id},current_period_end:2000000000}]}};
 await reconcileSubscription(live,{subscriptions:{retrieve:async()=>sub}},sub.id,catalog);
 assert.equal((await environmentSubscription({DB,...settings},'u')).plan,'starter');
 assert.equal((await environmentSubscription({DB,STRIPE_MODE:'sandbox'},'u')).plan,'team');
 const notice=await live.prepare('SELECT detail FROM novatek_billing_notifications').first();assert.equal(JSON.parse(notice.detail).sandbox,false);
 assert.equal((await DB.prepare('SELECT count(*) AS n FROM novatek_billing_notifications').first()).n,0);
 sub.status='past_due';await reconcileSubscription(live,{subscriptions:{retrieve:async()=>sub}},sub.id,catalog);assert.equal((await environmentSubscription({DB,...settings},'u')).active,false);
 sub.status='canceled';await reconcileSubscription(live,{subscriptions:{retrieve:async()=>sub}},sub.id,catalog);assert.equal((await environmentSubscription({DB,...settings},'u')).status,'canceled');
});
test('production subscriptions from another application or user cannot activate access',async()=>{
 const DB=billingDatabase(database(),settings);await DB.prepare("INSERT INTO novatek_subscriptions(user_id,customer_id) VALUES ('u','cus_live')").run();
 for(const metadata of [{application:'ai_cloud',novatek_user:'u'},{application:'novatek_business_management',novatek_user:'other'},{}]){
 const result=await reconcileSubscription(DB,{subscriptions:{retrieve:async()=>({id:'sub_other',customer:'cus_live',livemode:true,metadata})}},'sub_other',catalog);assert.equal(result.ignored,true);
 }
 await assert.rejects(reconcileSubscription(DB,{subscriptions:{retrieve:async()=>({livemode:false})}},'sub_test',catalog),/environment mismatch/);
});
test('signed live events deduplicate while checkout paused; test and foreign account events are rejected',async()=>{
 const env={DB:database(),...settings,LIVE_BILLING_ENABLED:'false'},stripe=new Stripe(key);
 const send=async override=>{const payload=JSON.stringify({id:'evt_live_fixture',type:'ignored.test',created:Math.floor(Date.now()/1000),livemode:true,data:{object:{id:'obj_fixture'}},...override});return stripeEndpoint(new Request('https://demo.novatekbusinesssolutions.com/api/stripe/webhook',{method:'POST',headers:{'stripe-signature':stripe.webhooks.generateTestHeaderString({payload,secret:env.STRIPE_WEBHOOK_SECRET})},body:payload}),env)};
 assert.equal((await send({livemode:false})).status,400);assert.equal((await send({account:'acct_foreign'})).status,400);
 assert.equal((await send({})).status,200);assert.equal((await (await send({})).json()).duplicate,true);
});
test('all eight live plan choices enforce server prices and renewal metadata',()=>{
 for(const price of catalog.prices){const params=checkoutParams({id:'u'},{plan:price.lookupKey.split('_')[1],interval:price.interval,requestId:'request-fixture-123456',price:'evil',amount:1},'https://demo.novatekbusinesssolutions.com',catalog);assert.equal(params.line_items[0].price,price.id);assert.equal(params.line_items[0].quantity,1);assert.equal(params.subscription_data.metadata.application,'novatek_business_management');assert.equal(params.subscription_data.trial_period_days,undefined);}
});
test('live checkout attempt cap resets daily while sandbox remains bounded',()=>{
 const day=Date.parse('2026-09-28T12:00:00Z');assert.notEqual(checkoutAttemptKey('u','live',day),checkoutAttemptKey('u','live',day+86400000));assert.equal(checkoutAttemptKey('u','sandbox',day),'u');
});
test('checkout checks current provider account and full price details before creating anything',async()=>{
 const p=catalog.prices[0],account={id:catalog.account,charges_enabled:true},price={id:p.id,livemode:true,active:true,unit_amount:p.amount,currency:p.currency,product:p.product,recurring:{interval:p.interval,interval_count:1,usage_type:'licensed'}};
 const api=(a={},v={})=>({accounts:{retrieve:async()=>({...account,...a})},prices:{retrieve:async()=>({...price,...v})}});
 await verifyLiveCheckout(api(),catalog,p.id);
 for(const bad of [{id:'other'},{charges_enabled:false}])await assert.rejects(verifyLiveCheckout(api(bad),catalog,p.id));
 for(const bad of [{livemode:false},{active:false},{unit_amount:1},{currency:'eur'},{product:'prod_foreign'},{recurring:{interval:'week',interval_count:1,usage_type:'licensed'}}])await assert.rejects(verifyLiveCheckout(api({},bad),catalog,p.id));
});
