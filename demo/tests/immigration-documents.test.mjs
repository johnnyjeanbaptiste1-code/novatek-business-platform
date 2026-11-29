import test from 'node:test';import assert from 'node:assert/strict';
import {validateDocuments,applyDocumentDetails} from '../dist/immigration-documents-model.js';
import {validateCase,seal,unseal} from '../worker/private-cases.js';
const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222',f='33333333-3333-4333-8333-333333333333',d='44444444-4444-4444-8444-444444444444';
const people=()=>[{id:a,role:'Applicant',values:{given:'Jacques'},reviewed:true},{id:b,role:'Sponsor',values:{given:'Marie'},reviewed:true}];
const form=()=>({id:f,name:'Practice.pdf',pdf:btoa('%PDF-fixture'),mapping:{Name:a+':given'}});
const doc=()=>({id:d,name:'Household.txt',label:'Jacques and Marie — shared address',type:'Address evidence',mime:'text/plain',data:btoa('Street address: 100 Fictional Lane'),primaryPerson:a,people:[a,b],forms:[f]});
test('source originals, labels and multi-person/form links survive encrypted save and reopen validation',async()=>{
 const snapshot=validateCase({format:'novatek-immigration-case-v1',people:people(),forms:[form()],documents:[doc()]});
 const env={CASE_VAULT_KEY:'ab'.repeat(32)},encrypted=await seal(env,snapshot,a+':case');assert.ok(!encrypted.includes('Fictional'));const opened=validateCase(await unseal(env,encrypted,a+':case'));assert.deepEqual(opened.documents,[doc()]);assert.equal(opened.forms[0].id,f);assert.equal(opened.people[0].reviewed,false);await assert.rejects(()=>unseal(env,encrypted,b+':case'));
});
test('legacy cases remain readable without source documents or stable form IDs',()=>{const old=form();delete old.id;const result=validateCase({format:'novatek-immigration-case-v1',people:people(),forms:[old]});assert.deepEqual(result.documents,[])});
test('document links cannot reference other cases, malformed files, duplicate IDs or oversized data',()=>{
 for(const changes of [{people:[]},{people:[f]},{forms:[a]},{mime:'image/png'},{label:''},{data:btoa('x'.repeat(2*1024*1024+1))}])assert.throws(()=>validateDocuments([{...doc(),...changes}],people(),[form()]));assert.throws(()=>validateDocuments([doc(),doc()],people(),[form()]));
});
test('shared fields require explicit targets and edits are atomic with replacement confirmation',()=>{
 const ps=people();applyDocumentDetails(doc(),ps,[{key:'street',value:'100 Fictional Lane',person:'all'}],['given','street']);assert.equal(ps[0].values.street,ps[1].values.street);assert.ok(ps.every(p=>!p.reviewed));
 assert.throws(()=>applyDocumentDetails(doc(),ps,[{key:'given',value:'Changed',person:a},{key:'street',value:'Other',person:b}],['given','street']),/Confirm replacement/);assert.equal(ps[0].values.given,'Jacques');
 assert.throws(()=>applyDocumentDetails(doc(),ps,[{key:'given',value:'Wrong',person:f,replace:true}],['given']),/Choose a person/);
 applyDocumentDetails(doc(),ps,[{key:'given',value:'Corrected',person:a,replace:true}],['given']);assert.equal(ps[0].values.given,'Corrected');assert.equal(ps[1].values.given,'Marie');
});
