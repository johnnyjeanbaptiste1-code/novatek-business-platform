import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
test('account security only reports enabled after successful factor verification and clears the setup display',async()=>{
 const nodes=new Map(),removed=[];let verified=false,challengeError=true;
 const element=id=>{if(!nodes.has(id))nodes.set(id,{hidden:false,disabled:false,value:'',textContent:'',events:{},addEventListener(type,fn){this.events[type]=fn},removeAttribute(name){delete this[name]},focus(){},querySelector(){return element('submit')}});return nodes.get(id)};
 const client={auth:{getUser:async()=>({data:{user:{email:'owner@example.test'}}}),mfa:{listFactors:async()=>({data:{totp:verified?[{status:'verified'}]:[]}}),enroll:async()=>({data:{id:'test-factor',totp:{qr_code:'<svg></svg>'}}}),challengeAndVerify:async({factorId,code})=>{assert.equal(factorId,'test-factor');assert.equal(code,'123456');if(challengeError)return {error:Error('Invalid verification code')};verified=true;return {}}}}};
 const ctx=vm.createContext({authClient:async()=>client,document:{getElementById:element},localStorage:{removeItem:key=>removed.push(key)},setTimeout,clearTimeout,encodeURIComponent});
 vm.runInContext(readFileSync(new URL('../dist/account-security.js',import.meta.url),'utf8').replace(/^import[^\n]*\n/,''),ctx);await new Promise(resolve=>setImmediate(resolve));
 assert.match(element('status').textContent,/not enabled/);assert.match(element('account').textContent,/owner@example.test/);
 await element('enroll').events.click();assert.equal(element('setup').hidden,false);assert.ok(element('qr').src);
 element('code').value='123456';const event={preventDefault(){},currentTarget:element('verify')};
 await element('verify').events.submit(event);assert.match(element('status').textContent,/Invalid/);assert.equal(element('setup').hidden,false);assert.equal(removed.length,0);
 challengeError=false;await element('verify').events.submit(event);assert.match(element('status').textContent,/Authenticator enabled/);assert.equal(element('setup').hidden,true);assert.equal(element('qr').src,undefined);assert.equal(element('code').value,'');assert.deepEqual(removed,['novatek-trusted-offline-v1']);
});
