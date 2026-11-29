import test from 'node:test';
import assert from 'node:assert/strict';
import {subscriptionSnapshot} from '../worker/subscriptions.js';
import catalog from '../worker/stripe-sandbox-prices.json' with {type:'json'};
test('portal cancellation dates are recognized without the legacy flag',()=>{
 const sub={status:'active',cancel_at_period_end:false,items:{data:[{quantity:1,price:{id:catalog.prices[0].id},current_period_end:2000000000}]}};
 assert.equal(subscriptionSnapshot({...sub,cancel_at:2000000000}).cancel,true);
 assert.equal(subscriptionSnapshot({...sub,cancel_at:null}).cancel,false);
 assert.equal(subscriptionSnapshot({...sub,cancel_at_period_end:true}).cancel,true);
 assert.equal(subscriptionSnapshot({...sub,status:'canceled',cancel_at:2000000000}).cancel,false);
});
