import test from 'node:test';
import assert from 'node:assert/strict';
import {serviceTerminology as label} from '../dist/service-terminology.js';
import {categories,presets} from '../dist/industry-config.js';
import {offerings} from '../dist/demo-offerings.js';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
test('legacy industry still resolves its menus and public demo',()=>{
 assert.ok(categories['Immigration services'].includes('Immigration forms'));
 assert.ok(presets['Immigration services']);
 assert.equal(label(offerings.find(x=>x.id==='immigration').label),'Non-Lawyer Immigration Services');
});
test('new document headers use the descriptor, retaining legal identity',()=>{
 const context=vm.createContext({window:{nvServiceTerminology:label},state:{industry:'Immigration services',lang:'en',business:'BEST IMMIGRATION SERVICES INC',businessProfile:{}},document:{addEventListener(){}},addEventListener(){}});
 vm.runInContext(readFileSync('dist/business-branding.js','utf8'),context);
 assert.equal(context.window.NovaTekBranding.current().name,'BEST IMMIGRATION SERVICES INC');
 assert.match(context.window.NovaTekBranding.header(),/Non-Lawyer Immigration Services/);
 context.state.lang='fr';assert.match(context.window.NovaTekBranding.header(),/Services d’immigration non juridiques/);
 context.state.industry='Retail';assert.equal(context.window.NovaTekBranding.header(),'');
});
test('translation wrapper keeps old keys usable in all four languages',()=>{
 const source=readFileSync('dist/workflow-language.js','utf8').split('(()=>{let lang=')[0];
 const c=vm.createContext({window:{}});vm.runInContext(source,c);
 for(const lang of ['en','fr','ht','es'])assert.equal(c.window.nvTranslate('Immigration services',lang),label('Immigration services',lang));
 assert.equal(c.window.nvTranslate('BEST IMMIGRATION SERVICES INC','en'),'BEST IMMIGRATION SERVICES INC');
});
test('service wording is localized and idempotent without renaming the company',()=>{
 const expected={en:'Non-Lawyer Immigration Services',fr:'Services d’immigration non juridiques',ht:'Sèvis imigrasyon pou moun ki pa avoka',es:'Servicios de inmigración no jurídicos'};
 for(const [language,value] of Object.entries(expected)){
  assert.equal(label('Immigration services',language),value);
  assert.equal(label(value,language),value);
  assert.equal(label('Best Immigration Services Inc.',language),'Best Immigration Services Inc.');
  assert.equal(label('BEST IMMIGRATION SERVICES INC',language),'BEST IMMIGRATION SERVICES INC');
  assert.equal(label('U.S. Citizenship and Immigration Services',language),'U.S. Citizenship and Immigration Services');
  assert.equal(label('Choose Immigration services · Forms',language),'Choose '+value+' · Forms');
 }
});
