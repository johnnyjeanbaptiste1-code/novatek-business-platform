import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
import {offerings,availableOfferings,ownerOfferings,ownerAccess,publicIndustries,publicCategories,offeringFor} from '../dist/demo-offerings.js';
import {categories,industryChoices,categoryChoices} from '../dist/industry-config.js';import {resolvePackage} from '../dist/menu-packages.js';
import {publicOfferingById} from '../dist/demo-offerings.js';
test('landing deep links resolve every public demo and cannot expose restricted categories',()=>{for(const choice of offerings)assert.equal(publicOfferingById(choice.id),choice);for(const id of ['church','insurance','startup','Healthcare','unknown',''])assert.equal(publicOfferingById(id),undefined)});
test('demo entry bypasses account configuration and opens the public picker',()=>{const entry=readFileSync('dist/workspace-entry.js','utf8');assert.ok(entry.indexOf("get('demo')==='1'")<entry.indexOf('let tabAccount='));assert.ok(entry.includes("get('choose')==='1')window.nvDemoGallery()"));const landing=readFileSync('dist/landing/index.html','utf8');assert.ok(landing.includes('data-dest="/?demo=1&amp;choose=1"'));assert.ok(landing.includes('Request a demo ↗'));assert.ok(landing.includes('Other industries and business categories are available to view upon request.'));});
test('12 public examples resolve to supported categories and usable workflows',()=>{assert.equal(offerings.length,12);assert.equal(new Set(offerings.map(x=>x.id)).size,12);for(const x of offerings){assert.ok(categories[x.industry].includes(x.category));assert.ok(resolvePackage(x.industry,{category:x.category}).routes.includes('Invoices'));assert.equal(offeringFor(x.industry,x.category).id,x.id)}assert.equal(publicCategories('Construction & trades').length,3)});
test('only server-issued platform owner entitlement enables full selection',()=>{for(const a of [null,{user:{id:'a'},role:'Owner'},{user:{id:'a'},entitlement:{role:'customer',unlimited:true}},{entitlement:{role:'owner',unlimited:true}},{user:{id:'a'},offline:true,entitlement:{role:'owner',unlimited:true}}])assert.equal(ownerAccess(a),false);assert.equal(ownerAccess({user:{id:'a'},entitlement:{role:'owner',unlimited:true}}),true)});
test('public pickers hide nonselected categories and extra industry routes, owner retains full registry',()=>{try{globalThis.window={};assert.deepEqual(industryChoices('Healthcare'),publicIndustries());assert.deepEqual(categoryChoices('Healthcare'),[]);assert.deepEqual(categoryChoices('Beauty & personal care'),['Hair salon']);assert.ok(!resolvePackage('Services',{additionalIndustries:['Healthcare','Immigration services']}).routes.includes('Immigration forms'));window.nvAccount={user:{id:'owner'},entitlement:{role:'owner',unlimited:true}};assert.ok(industryChoices().includes('Healthcare'));assert.equal(categoryChoices('Beauty & personal care').length,7)}finally{delete globalThis.window}});
test('switching samples preserves transactions and never renames an authenticated company',()=>{const s={industry:'Retail',business:'Real Company',businessProfile:{},products:[],invoices:[{id:'keep'}]},ctx={window:{DemoOfferings:{offerings,availableOfferings,ownerAccess,offeringFor}},state:s,document:{addEventListener(){}},catalogIndustry:'',libraryCategory:'',ensureIndustryCatalog(){},save(){}};vm.createContext(ctx);vm.runInContext(readFileSync('dist/demo-offerings-ui.js','utf8'),ctx);ctx.nvChooseDemo('grocery');assert.equal(s.business,'Real Company');assert.equal(s.invoices[0].id,'keep');ctx.window.nvDemoOnly=true;ctx.nvChooseDemo('salon');assert.equal(s.business,'Belle Vie Hair Studio');assert.equal(s.businessProfile.category,'Hair salon');assert.equal(s.invoices.length,1)});

test('church and nonprofit demos are absent for visitors and ordinary business owners',()=>{
 const owner={user:{id:'platform-owner'},entitlement:{role:'owner',unlimited:true}};
 for(const account of [null,{user:{id:'business-owner'},entitlement:{role:'owner',unlimited:false}}]){
  assert.ok(!availableOfferings(account).some(x=>x.id==='church'));
  assert.equal(offeringFor('Churches & faith organizations','Churches',account),undefined);
 }
 assert.ok(!publicIndustries().includes('Churches & faith organizations'));
 assert.deepEqual(publicCategories('Nonprofit & community organizations'),[]);
 assert.equal(availableOfferings(owner).find(x=>x.id==='church').company,'Hope Community Church');
 assert.equal(ownerOfferings.length,1);
});
test('old church demo selections fall back safely and direct selection is blocked for visitors',()=>{
 const s={industry:'Churches & faith organizations',business:'Hope Community Church',businessProfile:{category:'Churches'},products:[],invoices:[{id:'keep'}]};
 const ctx={window:{nvDemoOnly:true,DemoOfferings:{offerings,availableOfferings,ownerAccess,offeringFor}},state:s,document:{addEventListener(){}},catalogIndustry:'',libraryCategory:'',ensureIndustryCatalog(){},save(){}};
 vm.createContext(ctx);vm.runInContext(readFileSync('dist/demo-offerings-ui.js','utf8'),ctx);
 ctx.nvDemoNormalize();assert.equal(s.industry,'Services');assert.equal(s.business,'Clearpath Business Services');
 ctx.nvChooseDemo('church');assert.equal(s.industry,'Services');assert.equal(s.invoices[0].id,'keep');
 ctx.window.nvAccount={user:{id:'platform-owner'},entitlement:{role:'owner',unlimited:true}};
 ctx.nvChooseDemo('church');assert.equal(s.industry,'Churches & faith organizations');
});
