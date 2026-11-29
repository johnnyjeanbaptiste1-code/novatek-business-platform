import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as lib from 'pdfjs-dist/legacy/build/pdf.mjs';
import {inspectPDFJS,fillPDFJS,suggestedMapping} from '../dist/immigration-pdf.js';
import {suggestField} from '../dist/immigration-model.js';
const people=[{id:'p',role:'Petitioner',reviewed:true,values:{given:'Jacques',middle:'Test',family:'Example',dob:'01/15/1990',birthCountry:'Haiti'}},{id:'b',role:'Beneficiary',reviewed:true,values:{given:'Marie',middle:'Demo',family:'Sample'}},{id:'s',role:'Sponsor',reviewed:true,values:{given:'Jean',middle:'Trial',family:'Fictional',dob:'03/10/1980'}}];
for(const [index,code] of ['I-130','I-130A','I-864'].entries())test(code+' official PDF preserves people, values, appearances and untouched fields',async()=>{
 const bytes=new Uint8Array(fs.readFileSync(new URL('./fixtures/uscis/'+code+'.pdf',import.meta.url))),fields=await inspectPDFJS(bytes,lib),person=people[index],mapping={};
 for(const field of fields){const key=suggestedMapping(field,person.role);if(key)mapping[field.name]=person.id+':'+key;assert.equal(suggestField(field.name,person.role),'');for(const other of people.filter(x=>x.id!==person.id))assert.equal(suggestedMapping(field,other.role),'')}
 assert.equal(Object.keys(mapping).length,[5,3,4][index]);
 const item={bytes,mapping,reviewed:true,editionChecked:true};
 await assert.rejects(()=>fillPDFJS({...item,reviewed:false},people,lib),/Review/);
 const output=await fillPDFJS(item,people,lib),saved=await inspectPDFJS(output.bytes,lib);
 for(const field of saved)assert.equal(field.existing,mapping[field.name]?person.values[mapping[field.name].split(':')[1]]:fields.find(x=>x.name===field.name).existing);
 const docTask=lib.getDocument({data:output.bytes.slice(),enableXfa:false}),pdf=await docTask.promise,canonical=await pdf.getFieldObjects(),tree=canonical instanceof Map?Object.fromEntries(canonical):canonical,seen=new Set();
 try{for(let n=1;n<=pdf.numPages;n++){for(const a of await (await pdf.getPage(n)).getAnnotations()){if(mapping[a.fieldName]){const value=person.values[mapping[a.fieldName].split(':')[1]];assert.equal(a.fieldValue,value);assert.ok(a.hasAppearance);assert.ok(tree[a.fieldName].some(f=>f.id===a.id&&f.value===value));seen.add(a.fieldName)}}}assert.equal(seen.size,Object.keys(mapping).length)}finally{await docTask.destroy()}
 // Changing file bytes must not silently apply an edition-specific mapping.
 const changed=new Uint8Array(bytes.length+1);changed.set(bytes);changed[bytes.length]=10;assert.ok((await inspectPDFJS(changed,lib)).every(x=>!x.suggestion));
});
test('unqualified relatives and historic names never receive automatic profile suggestions',()=>{for(const name of ['form1[0].Pt2Line24_FamilyName[0]','Parent_FamilyName','Sponsor_FormerFamilyName','FamilyName','Spouse_GivenName'])assert.equal(suggestField(name,'Sponsor'),'')});
