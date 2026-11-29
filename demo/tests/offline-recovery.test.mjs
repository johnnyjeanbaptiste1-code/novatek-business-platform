import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const code=readFileSync('dist/sync.js','utf8');
function device(store=new Map(),initial={contacts:[]}){
 const ctx=vm.createContext({structuredClone,console,Date,AbortSignal,setTimeout:()=>0,clearTimeout(){},setInterval(){},localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},window:{addEventListener(){}},document:{addEventListener(){},activeElement:null,hidden:false},state:structuredClone(initial),offline:true,isOffline(){return this.offline},updateConnectionUI(){},renderPage(){},$:s=>s==='#modal'?{open:false}:null,toast(){},esc:String,close(){},modal(t,b,save){ctx.choose=save}});
 vm.runInContext('function isOffline(){return offline}',ctx);vm.runInContext(code,ctx);return ctx;
}
test('offline changes survive restart and reconnect without duplicates',async()=>{
 const store=new Map(),base={contacts:[{id:'a',name:'Original'}]};store.set('novatek-sync-v1',JSON.stringify({revision:1,base}));
 const first=device(store,base);vm.runInContext("state.contacts.push({id:'b',name:'Offline addition'});state.contacts[0].name='Offline edit';applyWorkspace(workspaceSnapshot())",first);
 const restarted=device(store,JSON.parse(store.get('novatek-demo-v1')));let cloud={revision:1,data:base},puts=0;
 restarted.fetch=async(_url,options)=>{if(options.method==='PUT'){puts++;const body=JSON.parse(options.body);assert.equal(body.revision,cloud.revision);cloud={revision:cloud.revision+1,data:body.data}}return new Response(JSON.stringify(cloud),{headers:{'Content-Type':'application/json'}})};
 await vm.runInContext('syncWorkspace()',restarted);assert.equal(puts,0);
 await vm.runInContext('offline=false;syncWorkspace()',restarted);await vm.runInContext('syncWorkspace()',restarted);
 assert.equal(puts,1);assert.equal(cloud.data.contacts.length,2);assert.equal(cloud.data.contacts[0].name,'Offline edit');
});
test('conflict review preserves unrelated edits made while review was pending',()=>{
 const c=device(undefined,{contacts:[{id:'a',name:'Local',phone:'1'}]});
 vm.runInContext(`const original=workspaceSnapshot();const remote={contacts:[{id:'a',name:'Remote',phone:'1'}]};syncConflict={...mergeWorkspace({contacts:[{id:'a',name:'Base',phone:'1'}]},original,remote),local:original,revision:2,cloud:remote};state.contacts[0].phone='2';state.contacts.push({id:'b',name:'New while waiting'});resolveSyncConflicts();choose({get:()=> 'remote'});`,c);
 const state=JSON.parse(vm.runInContext('JSON.stringify(state)',c));assert.equal(state.contacts[0].name,'Remote');assert.equal(state.contacts[0].phone,'2');assert.equal(state.contacts[1].name,'New while waiting');
});
test('another edit to the conflicting field requires review again instead of losing data',()=>{
 const c=device(undefined,{contacts:[{id:'a',name:'Local'}]});vm.runInContext(`const original=workspaceSnapshot(),remote={contacts:[{id:'a',name:'Remote'}]};syncConflict={...mergeWorkspace({contacts:[{id:'a',name:'Base'}]},original,remote),local:original,revision:2,cloud:remote};state.contacts[0].name='Later local';resolveSyncConflicts();choose({get:()=> 'remote'});`,c);
 assert.equal(vm.runInContext('state.contacts[0].name',c),'Later local');assert.equal(vm.runInContext('syncConflict.conflicts.length',c),1);
 vm.runInContext("choose({get:()=> 'remote'})",c);assert.equal(vm.runInContext('state.contacts[0].name',c),'Remote');
});
