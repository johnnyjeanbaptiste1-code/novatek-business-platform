import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import * as CampaignModel from '../dist/campaign-model.js';
import * as Templates from '../dist/communication-template-library.js';
const code=fs.readFileSync(new URL('../dist/communication-suite.js',import.meta.url),'utf8');
function fixture(){
 const result={},listeners={},form={dataset:{},querySelector:()=>null},config={people:[{id:'a',kind:'contact',name:'Alex Fictional',email:'alex@example.test'},{id:'b',kind:'contact',name:'Bea',email:'bea@example.test'}],groups:[],assets:[],identity:{name:'Fictional Studio',replyTo:'replies@example.test',verifiedAccountEmail:'owner@example.test'},allowance:{remaining:20},rates:{},senders:{}};
 const c=vm.createContext({CampaignModel,crypto,Intl,Date,console,FormData,window:{nvUiDictionary:{}},state:{business:'Fictional Studio',lang:'en',messages:[]},document:{addEventListener:(event,fn)=>listeners[event]=fn,getElementById:()=>form},esc:v=>String(v??'').replaceAll('<','&lt;'),t:s=>s,selectField:(label,name,options,value)=>`<select name="${name}" aria-label="${label}">${options.map(o=>`<option>${Array.isArray(o)?o[1]:o}</option>`).join('')}</select>`,field:(label,name)=>`<input name="${name}" aria-label="${label}">`,modal:(title,body,submit,label)=>Object.assign(result,{title,body,submit,label}),commTemplates:{Greeting:['Hi {first_name} from {business}','Bonjour {first_name} de {business}','Bonjou {first_name} nan {business}','Hola {first_name} de {business}']},commCopy:{Greeting:['Salutation','Bonjou','Saludo']},save(){result.saved=true},close(){},renderPage(){},toast(){}});
 vm.runInContext(code,c);c.config=config;vm.runInContext("suite={config,step:0,channel:'Email',purpose:'service',audience:'customers',selected:['contact:a'],language:'en',template:'Greeting',subject:'Notice',body:'Hello {first_name}',attachments:[],when:'now',requestId:'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'}",c);
 return{c,result,config,form,listeners,run:s=>vm.runInContext(s,c)};
}
test('guided screens keep chosen recipients and edited text, and preview only selected recipients',()=>{
 const f=fixture();f.run('suiteRender()');assert.match(f.result.body,/aria-current="step"/);assert.match(f.result.body,/name="audience"/);assert.match(f.result.body,/name="suitePerson" value="contact:a" checked/);
 f.run("suite.step=1;suite.body='Edited text';suiteRender()");assert.match(f.result.body,/Edited text/);assert.match(f.result.body,/name="language"/);assert.match(f.result.body,/Use template/);
 f.run('suite.step=2;suiteRender()');assert.match(f.result.body,/alex@example.test/);assert.doesNotMatch(f.result.body,/bea@example.test/);assert.match(f.result.body,/Not verified/);assert.match(f.result.body,/replies@example.test/);
 f.run('suite.step=3;suiteRender()');assert.match(f.result.body,/name="when"/);assert.match(f.result.body,/name="consent"/);assert.equal(f.result.submit,null);
 f.run('suite.step=1;suiteRender()');assert.match(f.result.body,/Edited text/);assert.equal(f.run('suite.selected.length'),1);
});
test('template application and personalized drafts work in all four languages without sending',()=>{
 const f=fixture();for(const [language,text]of [['en','Hi Alex'],['fr','Bonjour Alex'],['ht','Bonjou Alex'],['es','Hola Alex']]){f.c.language=language;f.run('suite.language=language;suiteApplyTemplate()');assert.ok(f.run('suiteItems()[0].body').startsWith(text));assert.ok(f.run('suiteItems()[0].body').includes('Fictional Studio'))}
 f.run('suiteSaveDrafts()');assert.equal(f.c.state.messages.length,1);assert.equal(f.c.state.messages[0].status,'Draft');assert.equal(f.c.state.messages[0].deliveryId,undefined);assert.equal(f.c.state.messages[0].context.suite.config,undefined);assert.equal(f.result.saved,true);
});
test('critical guided controls are translated in French, Haitian Creole and Spanish',()=>{
 const f=fixture();for(const name of ['Audience','Message','Preview','Review and schedule','Groups and preferences','Send test to my inbox','Business allowance','Queue reviewed messages','Save drafts','Reply address'])for(const lang of ['fr','ht','es'])assert.ok(f.c.window.nvUiDictionary[name][lang]);
});
test('purpose changes filter templates and retain custom subject and body',()=>{
 const f=fixture();Object.assign(f.c.commTemplates,Object.fromEntries(Templates.catalog.map(r=>[r.key,r.body])));f.c.commTemplateOptions=purpose=>Templates.options(purpose,Object.keys(f.c.commTemplates));
 f.run("suite.purpose='marketing';suite.template='Business introduction';suiteApplyTemplate()");assert.ok(f.run('suiteCanReplaceTemplate()'));
 f.run("suite.subject='My own subject'");assert.equal(f.run('suiteCanReplaceTemplate()'),false);
 f.run("suite.purpose='service';suiteReconcileTemplate();suiteRender()");assert.equal(f.run('suite.template'),'Write from scratch');assert.equal(f.run('suite.subject'),'My own subject');assert.match(f.result.body,/Appointment reminder/);assert.doesNotMatch(f.result.body,/<option>Special offer/);
 f.run("suite.audience='employees';suiteRender()");assert.match(f.result.body,/Internal message template/);assert.match(f.result.body,/Team meeting invitation/);assert.doesNotMatch(f.result.body,/<option>Appointment reminder/);
});
