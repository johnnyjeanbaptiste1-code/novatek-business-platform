import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import worker from '../dist/server/index.js';
test('public trust documentation loads without exposing account state or a paywall',async()=>{
 for(const path of ['/landing/trust','/landing/trust.html','/landing/trust/']){const response=await worker.fetch(new Request('https://demo.example'+path),{});assert.equal(response.status,200);const html=await response.text();assert.ok(html.includes('live and operational in production'));assert.ok(html.includes('does not verify customer checkout, payment, renewal or cancellation'));assert.ok(html.includes('No BAA or SOC 2 certification is claimed'));assert.ok(html.includes('not an uptime guarantee'));assert.ok(html.includes('/?view=Billing&demo=1'));assert.ok(!html.includes('rk_test_'));assert.ok(!html.includes('sb_secret_'));assert.ok(!html.includes('sk_live_'));}
});
test('empty branch notifications link directly to fictional examples without writing account data',()=>{
 const source=fs.readFileSync('dist/fulfillment.js','utf8');assert.ok(source.includes('/?view=Today&amp;demo=1#branch-order-notifications'));assert.ok(source.includes('No orders are saved in this business yet.'));assert.ok(source.includes('id="branch-order-notifications"'));
});
