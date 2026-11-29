import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const loader=readFileSync('dist/workspace-entry.js','utf8').split(/\r?\n/).find(l=>l.startsWith('async function load()'));
function fixture(fail){
 const requested=[],removed=[],executed=[],pending=[];
 const document={createElement:()=>({remove(){removed.push(this.href)}}),head:{append(el){requested.push(el.href)}},body:{append(el){executed.push(el.src);pending.push(()=>el.src===fail?el.onerror():el.onload())}}};
 const c=vm.createContext({document,scripts:['first.js','second.js','app.js']});vm.runInContext(loader,c);
 return {c,requested,removed,executed,pending};
}
test('workspace preloads all dependencies while executing in the required order',async()=>{
 const f=fixture(),p=vm.runInContext('load()',f.c);
 assert.deepEqual(f.requested,['first.js','second.js','app.js']);assert.deepEqual(f.executed,['first.js']);
 f.pending.shift()();await Promise.resolve();assert.deepEqual(f.executed,['first.js','second.js']);
 f.pending.shift()();await Promise.resolve();assert.deepEqual(f.executed,['first.js','second.js','app.js']);
 f.pending.shift()();await p;assert.deepEqual(f.removed,f.requested);
});
test('missing dependencies stop initialization and remove preload hints',async()=>{
 const f=fixture('second.js'),p=vm.runInContext('load()',f.c);f.pending.shift()();await Promise.resolve();f.pending.shift()();
 await assert.rejects(p,/second\.js/);assert.deepEqual(f.executed,['first.js','second.js']);assert.deepEqual(f.removed,f.requested);
});
