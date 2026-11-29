import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import{readFileSync}from'node:fs';
import{readiness}from'../dist/immigration-workflow-model.js';import * as ImmigrationDocuments from'../dist/immigration-documents-model.js';
const owner='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222';
test('guided readiness catches missing people, unsupported forms, empty mappings and incomplete reviews',()=>{
 const s={people:[{id:owner,values:{given:'Jacques'},reviewed:true}],forms:[{mapping:{Name:owner+':given'},editionChecked:true,reviewed:true}]};assert.deepEqual(readiness(s),[]);s.people[0].reviewed=false;assert.equal(readiness(s)[0].step,0);s.people[0].reviewed=true;s.forms[0].mapping.Name=other+':given';assert.ok(readiness(s).some(c=>c.message.includes('missing')));s.forms[0].error='unsupported';assert.ok(readiness(s).some(c=>c.message.includes('unsupported')));assert.ok(readiness({people:[],forms:[]}).some(c=>c.step===2));
});
test('document owner is preserved and must be a linked case person',()=>{const doc={id:crypto.randomUUID(),name:'shared.txt',label:'Shared evidence',type:'Other document',mime:'text/plain',data:btoa('Fictional shared address'),primaryPerson:owner,people:[owner,other],forms:[]},people=[{id:owner},{id:other}];assert.equal(ImmigrationDocuments.validateDocuments([doc],people,[])[0].primaryPerson,owner);assert.throws(()=>ImmigrationDocuments.validateDocuments([{...doc,primaryPerson:crypto.randomUUID()}],people,[]),/owner/)});
test('actual File uploads support multiple files, MIME fallback, per-file failures and duplicate prevention',async()=>{
 const s={active:owner,people:[{id:owner,values:{}}],forms:[],documents:[]};const ctx=vm.createContext({crypto,File,Uint8Array,atob,btoa,TextDecoder,setTimeout,clearTimeout,ImmigrationDocuments,immigrationSession:s,imB64:b=>Buffer.from(b).toString('base64'),t:x=>x,document:{addEventListener(){},getElementById(){return null}},imRefreshWorkflow(){}});
 vm.runInContext(readFileSync('dist/immigration-documents.js','utf8'),ctx);
 ctx.files=[new File(['First name: Jacques'], 'owner.txt'),new File(['Marriage evidence'],'shared.txt',{type:'text/plain'}),new File(['not a PDF'],'broken.pdf',{type:'application/pdf'})];
 await vm.runInContext('imUploadDocuments(files)',ctx);assert.equal(s.documents.length,2);assert.equal(s.documents[0].primaryPerson,owner);assert.equal(s.documents[0].mime,'text/plain');assert.match(vm.runInContext('imDocumentNotice',ctx),/broken.pdf/);
 await vm.runInContext('imUploadDocuments(files.slice(0,1))',ctx);assert.equal(s.documents.length,2);assert.match(vm.runInContext('imDocumentNotice',ctx),/already/);
 ctx.files=[new File(['x'.repeat(2*1024*1024+1)],'large.txt',{type:'text/plain'})];await vm.runInContext('imUploadDocuments(files)',ctx);assert.equal(s.documents.length,2);assert.match(vm.runInContext('imDocumentNotice',ctx),/2 MB/);
});
