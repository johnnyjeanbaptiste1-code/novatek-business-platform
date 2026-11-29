import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {organizationTerm,organizationTerms,resolvePackage} from '../dist/menu-packages.js';
import {terms as auditedTerms,dictionary as auditedDictionary} from '../dist/organization-terminology.js';
import {fundingClassification,organizationFundingTypes,organizationFunds} from '../dist/menu-packages.js';
test('organization terminology is limited to nonprofit industries and preserves routes',()=>{
 for(const industry of ['Churches & faith organizations','Nonprofit & community organizations']){
  assert.equal(organizationTerm('Sales pipeline',industry),'Outreach & funding pipeline');
  assert.equal(organizationTerm('Profit & loss',industry),'Income & expenses');
  assert.ok(resolvePackage(industry).reports.includes('Profit & loss'));
  assert.ok(resolvePackage(industry).routes.includes('Pipeline'));
 }
 for(const industry of ['Retail','Immigration services','Beauty & personal care'])for(const key of Object.keys(organizationTerms))assert.equal(organizationTerm(key,industry),key);
 assert.equal(organizationTerm('Custom fundraiser name','Churches & faith organizations'),'Custom fundraiser name');
});
test('contextual display translates in all languages and switches back without changing record identifiers',()=>{
 const dictionary={};for(const line of readFileSync(new URL('../localization/ui.tsv',import.meta.url),'utf8').trim().split(/\r?\n/)){const [key,fr,ht,es]=line.split('|');dictionary[key]={fr,ht,es}}
 Object.assign(dictionary,auditedDictionary);
 let industry='Churches & faith organizations';const window={nvUiDictionary:dictionary,nvIndustryTerminology:s=>organizationTerm(s,industry)};
 const source=readFileSync(new URL('../dist/workflow-language.js',import.meta.url),'utf8');
 const code=source.slice(source.indexOf('window.nvTranslate='),source.indexOf('(()=>{let lang='));
 vm.runInNewContext('let reverseSize,reverseTranslations;'+code,{window});
 for(const lang of ['en','fr','ht','es'])for(const [key,label] of Object.entries(organizationTerms))assert.equal(window.nvTranslate(key,lang),lang==='en'?label:dictionary[label][lang],key+' '+lang);
 assert.equal(window.nvTranslate('+ New deal','en'),'+ New funding opportunity');
 industry='Retail';assert.equal(window.nvTranslate('Sales pipeline','en'),'Sales pipeline');
});
test('audited terms have four-language coverage without relabeling other sectors or tax liabilities',()=>{
 for(const [key,label]of Object.entries(auditedTerms)){for(const lang of ['fr','ht','es'])assert.ok(auditedDictionary[label]?.[lang],key+' '+lang);assert.equal(organizationTerm(key,'Retail'),key)}
 assert.equal(organizationTerm('Sales tax payable','Churches & faith organizations'),'Sales tax payable');
 assert.equal(organizationTerm('NovaTek Business Solutions Inc.','Churches & faith organizations'),'NovaTek Business Solutions Inc.');
 assert.equal(organizationTerm('My customer’s own description','Churches & faith organizations'),'My customer’s own description');
});
test('fund source and designation remain independent; unknown values do not become income categories',()=>{
 for(const category of organizationFundingTypes)for(const fund of organizationFunds)assert.deepEqual(fundingClassification(category,fund),{fundingCategory:category,fundDesignation:fund});
 assert.deepEqual(fundingClassification('invalid','invalid'),{fundingCategory:'',fundDesignation:''});
 assert.equal(fundingClassification('Donations','Investment funds').fundingCategory,'Donations');
});
test('church Today uses community, resources and payment-request wording without altering standard businesses',()=>{for(const [key,value]of Object.entries({'Outstanding invoices':'Outstanding payment requests','Recent invoices':'Recent payment requests','Overdue invoices':'Past-due payment requests','Your first invoice':'Your first payment request','Invoice status':'Payment request status','Record payment':'Record funds received','Branch order notifications':'Location request notifications','Stock and supply alerts':'Supply & resource alerts'})){assert.equal(organizationTerm(key,'Churches & faith organizations'),value);assert.equal(organizationTerm(key,'Retail'),key)}});
