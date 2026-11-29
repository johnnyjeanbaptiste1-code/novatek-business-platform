import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
test('fictional demo shows real plan prices without checkout buttons or account calls',()=>{
 const context=vm.createContext({document:{addEventListener(){}},head:()=>'',t:s=>s,costPlannerPanel:()=>'<button data-cost-planner>Budget</button>'});
 vm.runInContext(fs.readFileSync(new URL('../dist/landing/plans.js',import.meta.url),'utf8'),context);
 vm.runInContext(fs.readFileSync(new URL('../dist/billing.js',import.meta.url),'utf8'),context);
 const monthly=vm.runInContext('demoBillingView()',context);
 const annual=vm.runInContext('billingAnnual=true;demoBillingView()',context);
 for(const plan of context.NovaTekPlans){assert.ok(monthly.includes('$'+plan.monthly));assert.ok(annual.includes('$'+plan.annual));}
 for(const html of [monthly,annual]){assert.ok(html.includes('data-cost-planner'));assert.ok(!html.includes('data-billing-plan'));assert.ok(!html.includes('manage-subscription'));}
});
