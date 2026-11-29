import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import * as CommunicationsModel from '../dist/communications-model.js';
const code=fs.readFileSync(new URL('../dist/communications.js',import.meta.url),'utf8');
function fixture(){
 const nodes={body:{value:'',lang:''},subject:{value:''},language:{value:'en'},template:{value:'Seasonal greeting'}};
 const notice={hidden:true},status={textContent:'',hidden:true};
 const form={dataset:{},elements:{namedItem:n=>nodes[n]},querySelector:()=>notice};
 const result={};
 const c=vm.createContext({CommunicationsModel,window:{nvUiDictionary:{}},state:{business:'Fictional Studio',lang:'en',contacts:[{id:'a',name:'Alex',email:'alex@example.test'}]},document:{addEventListener(){},getElementById:id=>id==='modal-form'?form:status,querySelector:()=>null},messageTemplates:[],setInterval(){},esc:String,t:s=>s,crypto,modal:(title,body,save,label)=>Object.assign(result,{title,body,save,label}),peopleContext:{actor:{id:'o',role:'Owner'},branches:[],data:{employees:[]}},PeopleModel:{manage:()=>true}});
 vm.runInContext(code,c);
 return{nodes,notice,status,form,result,c,run:s=>vm.runInContext(s,c)};
}
test('templates populate immediately and translate in all four message languages',()=>{
 const f=fixture();for(const [lang,expected]of [['en','Warm wishes'],['fr','Meilleurs vœux'],['ht','Bòn fèt'],['es','Felices fiestas']]){f.nodes.language.value=lang;f.run('commFill()');assert.ok(f.nodes.body.value.includes(expected));assert.ok(f.nodes.body.value.includes('Fictional Studio'));assert.equal(f.nodes.body.lang,lang)}
 f.nodes.template.value='New Year';f.run('commFill()');assert.match(f.nodes.body.value,/Feliz Año Nuevo/);assert.equal(f.nodes.subject.value,'Año Nuevo');
});
test('manual edits survive selection; explicit apply replaces them without native confirmation',()=>{
 const f=fixture();f.run('commFill()');f.nodes.body.value='My edited text';f.nodes.template.value='Christmas';f.run('commFill()');assert.equal(f.nodes.body.value,'My edited text');assert.equal(f.notice.hidden,false);f.run('commFill(true)');assert.match(f.nodes.body.value,/Merry Christmas/);assert.equal(f.notice.hidden,true);
});
test('blank template clears untouched content and translated UI copy is registered',()=>{
 const f=fixture();f.run('commFill()');f.nodes.template.value='Write from scratch';f.run('commFill()');assert.equal(f.nodes.body.value,'');assert.equal(f.nodes.subject.value,'');
 for(const key of ['Review recipients','Back to message','No eligible recipients.','Message language is independent of your workspace language. Custom text is not translated automatically.'])for(const lang of ['fr','ht','es'])assert.ok(f.c.window.nvUiDictionary[key][lang]);
});
test('empty recipients opens a useful review instead of silently aborting',()=>{
 const f=fixture();f.c.document.querySelector=selector=>selector==='[data-comm-back]'?{addEventListener(){}}:null;
 f.run("commReview(true,{subject:'Hello',body:'Fictional test',language:'en',audience:'all'})");assert.equal(f.result.title,'Review recipients');assert.match(f.result.body,/No eligible recipients/);assert.match(f.result.body,/HR &amp; People|HR & People/);assert.equal(f.result.save,null);assert.match(f.result.body,/Back to message/);
});
test('external recipient review requires consent and does not send',()=>{
 const f=fixture();f.c.document.querySelector=selector=>selector==='[data-comm-back]'?{addEventListener(){}}:null;
 f.run("commReview(false,{subject:'Hello',body:'Fictional test',language:'fr',channel:'Email',purpose:'service'})");assert.match(f.result.body,/alex@example.test/);assert.match(f.result.body,/name="consent" required/);assert.equal(f.result.label,'Save all drafts');assert.match(f.result.body,/Saving drafts does not send/);
});
test('recipient selection saves only checked drafts with their purpose and consent',async()=>{
 const f=fixture();Object.assign(f.c,{uid:()=>crypto.randomUUID(),messageDraftLanguage:'en',businessMessageSignature:()=> 'Fictional business',save(){},close(){}});
 f.c.state.contacts.push({id:'b',name:'Bea',email:'bea@example.test'});f.c.document.querySelector=selector=>selector==='[data-comm-back]'?{addEventListener(){}}:null;
 f.run("commReview(false,{subject:'Appointment',body:'Your appointment',language:'en',channel:'Email',purpose:'service'})");
 assert.match(f.result.body,/name="recipientIndex"/);const form=new FormData();form.append('consent','on');form.append('recipientIndex','1');await f.result.save(form);
 assert.equal(f.c.state.messages.length,1);assert.equal(f.c.state.messages[0].recipient,'bea@example.test');assert.equal(f.c.state.messages[0].context.purpose,'service');assert.equal(f.c.state.messages[0].context.consentConfirmed,true);assert.equal(f.c.state.messages[0].deliveryId,undefined);
});
test('queue and purpose controls have translations in all three additional languages',()=>{
 const f=fixture();for(const key of ['Message purpose','Service message','Marketing — drafts only','Review email queue','Cancel queued emails','Queue reviewed emails','Remaining shared daily allowance'])for(const lang of ['fr','ht','es'])assert.ok(f.c.window.nvUiDictionary[key][lang]);
});
test('internal preview excludes archived and inaccessible branches and matches reporting manager',()=>{
 const context={actor:{id:'s',role:'Staff',branchIds:['a']},branches:[{id:'a'},{id:'b'},{id:'c',archived:true}],data:{employees:[{id:'self',userId:'s',status:'Active',branchId:'a',managerId:'manager'},{id:'manager',userId:'m',status:'Active',branchId:'a'},{id:'other',userId:'z',status:'Active',branchId:'b'},{id:'archived',userId:'x',status:'Active',branchId:'c'}]}};
 assert.deepEqual(CommunicationsModel.internalRecipients(context,{audience:'manager'}).map(e=>e.id),['manager']);assert.deepEqual(CommunicationsModel.internalRecipients(context,{audience:'all'}),[]);context.actor={id:'m',role:'Manager',branchIds:['a']};assert.deepEqual(CommunicationsModel.internalRecipients(context,{audience:'all'}).map(e=>e.id),['self','manager']);context.actor={id:'o',role:'Owner'};assert.equal(CommunicationsModel.internalRecipients(context,{audience:'all'}).length,3);
});
