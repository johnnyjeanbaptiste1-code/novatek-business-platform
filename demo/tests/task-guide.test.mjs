import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import * as Model from '../dist/task-guide-model.js';
const options={canEdit:true,allowed:()=>true,balance:d=>d.balance};
function state(){return {business:'Example',industry:'Retail',lang:'en',contacts:[{id:'c',name:'Alex',email:'alex@example.test'},{id:'other',name:'Other'}],products:[{id:'p',industry:'Retail',price:25}],quotes:[{id:'old',contact:'c'}],invoices:[],messages:[]};}
const session=(s,goal='quote',extra={})=>Model.start(s,{goal,clientId:'c',id:'guide-1',...extra});
test('quote progress requires a new saved record for the chosen customer, never existing or unrelated records',()=>{
 const s=state(),g=session(s);assert.equal(Model.plan(s,g,options).next.id,'document');
 s.quotes.push({id:'other-new',contact:'other'},{id:'excluded',contact:'c',launchExcluded:true},{id:'cancelled',contact:'c',status:'Cancelled'});
 assert.equal(Model.plan(s,g,options).complete,false);s.quotes.push({id:'new',contact:'c',status:'Draft'});assert.equal(Model.plan(s,g,options).complete,true);
 s.quotes.at(-1).deletedAt='now';assert.equal(Model.plan(s,g,options).complete,false);
});
test('catalog readiness is limited to active current-industry items',()=>{
 const s=state();s.products=[{id:'x',industry:'Other'},{id:'gone',deletedAt:'now'},{id:'hidden',launchExcluded:true}];assert.equal(Model.plan(s,session(s),options).next.id,'catalog');
 s.products.push({id:'shared'});assert.equal(Model.plan(s,session(s),options).next.id,'document');
});
test('deleted customers and malformed sessions cannot produce completed progress',()=>{
 const s=state(),g=session(s);s.contacts[0].deletedAt='now';assert.equal(Model.plan(s,g,options).next.id,'client');assert.throws(()=>session(s),/current customer/);
 for(const v of [null,{}, {...g,goal:'send-all'}, {...g,baseline:'bad'}])assert.equal(Model.plan(s,v,options),null);
});
test('reminders reject wrong-client, paid, draft, cancelled and invalid-balance invoices',()=>{
 const s=state();s.invoices=[{id:'due',contact:'c',balance:10,status:'Sent'},{id:'wrong',contact:'other',balance:20,status:'Sent'},{id:'draft',contact:'c',balance:20,status:'Draft'},{id:'paid',contact:'c',balance:20,status:'Paid'},{id:'bad',contact:'c',balance:NaN,status:'Sent'}];
 assert.deepEqual(Model.openInvoices(s,'c',options.balance).map(d=>d.id),['due']);const g=session(s,'reminder',{invoiceId:'due'});assert.equal(Model.plan(s,g,options).next.id,'message');s.invoices[0].balance=0;assert.equal(Model.plan(s,g,options).next.id,'invoice');
});
test('message progress matches its guide and customer, not arbitrary drafts or delivery claims',()=>{
 const s=state(),g=session(s,'documents');s.messages=[{id:'a',contact:'c',context:{}},{id:'b',contact:'other',context:{taskGuideId:g.id}}];assert.equal(Model.plan(s,g,options).complete,false);
 s.messages.push({id:'correct',contact:'c',status:'Draft',context:{taskGuideId:g.id}});const p=Model.plan(s,g,options);assert.equal(p.complete,true);assert.equal(p.result.status,'Draft');
});
test('role or route restrictions block the next action without changing source records',()=>{
 const s=state(),g=session(s),before=JSON.stringify(s);assert.equal(Model.plan(s,g,{...options,canEdit:false}).next.blocked,true);assert.equal(Model.plan(s,g,{...options,allowed:r=>r!=='Quotes'}).next.blocked,true);assert.equal(JSON.stringify(s),before);
});
function ui(){
 const s=state(),stored=new Map(),calls=[],nodes={'task-guide-host':{innerHTML:'',scrollIntoView(){}},'task-guide-error':{textContent:''}},listeners={};let role='Owner',allowed=true,own=true,modalState;
 const c=vm.createContext({state:s,window:{TaskGuideModel:Model,nvStorageKey:key=>'user-1:'+key,nvUiDictionary:{}},sessionStorage:{getItem:k=>stored.get(k),setItem:(k,v)=>stored.set(k,v),removeItem:k=>stored.delete(k)},document:{getElementById:id=>nodes[id],addEventListener:(name,fn)=>listeners[name]=fn},page:'Today',flowSameWorkspace:()=>own,branchOwner:()=>'',uxRole:()=>role,nvMenuAllows:()=>allowed,invoiceBalance:d=>d.balance,esc:s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),t:s=>s,uid:()=>String(calls.length)+'-guide',selectField:(label,name,opts)=>`<select name="${name}">${opts.map(([id,text])=>`<option value="${id}">${text}</option>`).join('')}</select>`,modal:(title,body,submit)=>{modalState={title,body,submit}},close(){},renderPage:()=>calls.push('render'),toast:s=>calls.push(s),contactForm:c=>calls.push(['contact',c]),navigate:n=>calls.push(['navigate',n]),quickClientDocument:(kind,id)=>calls.push(['document',kind,id]),documentDetail:(kind,id)=>calls.push(['detail',kind,id]),communication:(...a)=>calls.push(['communication',...a]),documentMessageContext:()=>({summary:'Invoice'}),money:n=>'$'+n});
 vm.runInContext(readFileSync('dist/task-guide.js','utf8'),c);
 return {c,s,calls,nodes,listeners,stored,run:s=>vm.runInContext(s,c),modal:()=>modalState,setRole:r=>role=r,setAllowed:v=>allowed=v,setOwn:v=>own=v};
}
test('guided document action preselects the client and never saves or sends on its own',()=>{
 const u=ui();u.run("taskGuideStore(window.TaskGuideModel.start(state,{goal:'quote',clientId:'c',id:'g'}));taskGuideNext()");assert.deepEqual(u.calls,[['document','quotes','c']]);assert.equal(u.s.quotes.length,1);
 u.setRole('Viewer');u.run('taskGuideNext()');assert.equal(u.calls.filter(x=>Array.isArray(x)&&x[0]==='document').length,1);
});
test('guide context is separated by business, account and industry and survives navigation in the same tab',()=>{
 const u=ui();u.run("taskGuideStore(window.TaskGuideModel.start(state,{goal:'quote',clientId:'c',id:'g'}))");assert.equal(u.run('taskGuideRead().id'),'g');u.s.business='Other business';assert.equal(u.run('taskGuideRead()'),null);u.s.business='Example';assert.equal(u.run('taskGuideRead().id'),'g');u.s.industry='Services';assert.equal(u.run('taskGuideRead()'),null);u.s.industry='Retail';u.c.window.nvStorageKey=k=>'user-2:'+k;assert.equal(u.run('taskGuideRead()'),null);
});
test('missing-document review preserves customer association and stale guide cannot open a draft',()=>{
 const u=ui();u.run("taskGuideStore(window.TaskGuideModel.start(state,{goal:'documents',clientId:'c',id:'g'}));taskGuideNext()");const stale=u.modal().submit;u.run('taskGuideStore(null)');stale(new Map([['guideMissing','Address proof']]));assert.equal(u.calls.some(x=>Array.isArray(x)&&x[0]==='communication'),false);
 u.run("taskGuideStore(window.TaskGuideModel.start(state,{goal:'documents',clientId:'c',id:'g2'}));taskGuideNext()");u.modal().submit(new Map([['guideMissing','Address proof']]));const sent=u.calls.find(x=>Array.isArray(x)&&x[0]==='communication');assert.equal(sent[1],'c');assert.equal(sent[3].taskGuideId,'g2');assert.equal(sent[3].summary,'Address proof');assert.equal(u.s.messages.length,0);
});
test('invoice balance changes between selection and continue are rechecked',()=>{
 const u=ui();u.s.invoices=[{id:'i',contact:'c',status:'Sent',balance:10}];u.run("taskGuideStore(window.TaskGuideModel.start(state,{goal:'reminder',clientId:'c',id:'g'}));taskGuideNext()");u.s.invoices[0].balance=0;u.modal().submit(new Map([['guideInvoice','i']]));assert.equal(u.run('taskGuideRead().invoiceId'),'');assert.equal(u.calls.at(-1),'The records changed. Review the next step again.');
});
test('read-only or foreign workspace access never starts guidance or exposes a foreign guide panel',()=>{
 const u=ui();u.setOwn(false);assert.equal(u.run('taskGuidePanel()'),'');u.run('taskGuideStart()');assert.equal(u.modal(),undefined);u.setOwn(true);u.setRole('Viewer');u.run('taskGuideStart()');assert.equal(u.modal(),undefined);
});
test('guide strings cover all four languages and user names are escaped',()=>{
 const u=ui();for(const g of Model.goals)for(const lang of ['en','fr','ht','es']){u.s.lang=lang;u.c.label=g.label;assert.ok(u.run('taskGuideText(label)'));if(lang!=='en')assert.notEqual(u.run('taskGuideText(label)'),g.label);}
 u.s.contacts[0].name='<img onerror=x>';u.run("taskGuideStore(window.TaskGuideModel.start(state,{goal:'quote',clientId:'c',id:'g'}))");const html=u.run('taskGuidePanel()');assert.ok(html.includes('&lt;img'));assert.ok(!html.includes('<img'));assert.ok(html.includes('aria-current="step"'));
 for(const values of Object.values(u.run('taskGuideCopy')))assert.equal(values.length,3);
});
