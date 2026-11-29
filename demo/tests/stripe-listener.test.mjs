import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {createWebhookListener,verifyCliSandbox} from '../local-stripe-listener.mjs';
function fixture(){const child=new EventEmitter();child.stdout=new EventEmitter();child.stderr=new EventEmitter();child.kill=()=>{child.killed=true};return child}
test('CLI authorization rejects another account or live mode',async()=>{
 for(const identity of [{account_id:'other',mode:'test'},{account_id:'acct_1UEqbHPIBcPV4qmt',mode:'live'}])await assert.rejects(verifyCliSandbox({},async()=>({stdout:JSON.stringify(identity)})),/sandbox/);
 await verifyCliSandbox({},async()=>({stdout:JSON.stringify({account_id:'acct_1UEqbHPIBcPV4qmt',mode:'test'})}));
});
test('OAuth listener verifies identity and does not pass the restricted key',async()=>{
 const child=fixture(),env={};let verified=false,options,args;
 const listener=createWebhookListener(env,{useCliLogin:true,verifyIdentity:async e=>{assert.equal(e.STRIPE_API_KEY,undefined);verified=true},launch:(_exe,a,o)=>{assert.equal(verified,true);args=a;options=o;return child}});
 const pending=listener.start('rk_test_'+'0'.repeat(24));await new Promise(resolve=>setImmediate(resolve));
 assert.ok(args.includes('novatek-business-management'));assert.equal(options.env.STRIPE_API_KEY,undefined);
 child.stderr.emit('data',Buffer.from('Ready! whsec_testsecret\n'));await pending;listener.stop();
 let launched=false;
 const denied=createWebhookListener({}, {useCliLogin:true,verifyIdentity:async()=>{throw Error('wrong account')},launch:()=>{launched=true}});
 await assert.rejects(denied.start('rk_test_'+'0'.repeat(24)),/authorization/);assert.equal(launched,false);
});
test('listener keeps secrets out of arguments and disables billing when the child exits',async()=>{
 const child=fixture(),env={};let args,options;
 const listener=createWebhookListener(env,{launch:(_exe,a,o)=>{args=a;options=o;return child}});
 const key='rk_test_'+'0'.repeat(24),pending=listener.start(key);
 assert.equal(args.includes('--live'),false);assert.equal(args.includes(key),false);assert.ok(args.includes('@self'));assert.equal(options.windowsHide,true);assert.equal(options.env.STRIPE_API_KEY,key);
 child.stderr.emit('data',Buffer.from('Ready! signing secret is whsec_abc'));assert.equal(env.STRIPE_WEBHOOK_SECRET,undefined);child.stderr.emit('data',Buffer.from('123\n'));await pending;
 assert.equal(env.STRIPE_WEBHOOK_SECRET,'whsec_abc123');
 assert.equal(listener.status().status,'connected');child.emit('exit',1);assert.equal(env.STRIPE_WEBHOOK_SECRET,undefined);assert.equal(listener.status().status,'disconnected');
});
test('listener permission failure is sanitized, kills the child and cannot enable checkout',async()=>{const child=fixture(),env={};const listener=createWebhookListener(env,{launch:()=>child});const key='rk_test_'+'0'.repeat(24);const pending=listener.start(key);child.stderr.emit('data',Buffer.from('403 more_permissions_required '+key));await assert.rejects(pending,err=>!err.message.includes(key)&&/permission/.test(err.message));assert.equal(child.killed,true);assert.equal(env.STRIPE_WEBHOOK_SECRET,undefined)});
test('listener times out without retaining a signing secret',async()=>{const child=fixture(),env={};const listener=createWebhookListener(env,{launch:()=>child,timeoutMs:10});await assert.rejects(listener.start('rk_test_'+'0'.repeat(24)),/timed out/);assert.equal(child.killed,true);assert.equal(env.STRIPE_WEBHOOK_SECRET,undefined)});
