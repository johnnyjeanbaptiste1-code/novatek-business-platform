import test from 'node:test';import assert from 'node:assert/strict';
import * as M from '../dist/branch-model.js';import {createBranchDemo,seedBranchOrderDemo} from '../dist/branch-demo-data.js';
test('fictional branch requests cover pickup and delivery with actionable statuses',()=>{
 const d=createBranchDemo(M,new Date('2026-09-27T14:00:00Z'));
 assert.equal(d.customerOrders.length,6);assert.equal(new Set(d.customerOrders.map(o=>o.fulfillmentMode)).size,3);
 assert.equal(d.customerOrders.filter(o=>o.status==='Requested').length,3);assert.equal(d.customerOrders.filter(o=>o.status==='Reserved').length,3);
 for(const o of d.customerOrders){assert.match(o.email,/@example\.test$/);assert.ok(d.clients.some(c=>c.id===o.clientId));if(o.fulfillmentMode==='Delivery')assert.equal(o.deliveryFee,1250);}
 const pending=d.customerOrders.find(o=>o.status==='Requested');const next=M.apply(d,'customer.reserve',{id:pending.id},{id:'fictional-owner',role:'Owner'},'test-reserve-demo').data;
 assert.equal(next.customerOrders.find(o=>o.id===pending.id).status,'Reserved');assert.deepEqual(next.journal,d.journal);
 assert.equal(seedBranchOrderDemo(M,next),next);
});
test('migration preserves transactions and never seeds a real business',()=>{
 const d=createBranchDemo(M,new Date('2026-09-27T14:00:00Z'));delete d.demoCustomerOrdersVersion;d.customerOrders=[];d.events=d.events.filter(e=>!e.action.startsWith('customer.'));
 const before=structuredClone(d.journal),migrated=seedBranchOrderDemo(M,d);
 assert.equal(migrated.customerOrders.length,6);assert.deepEqual(migrated.journal,before);assert.equal(seedBranchOrderDemo(M,migrated),migrated);
 const real=M.empty();assert.equal(seedBranchOrderDemo(M,real),real);
});
