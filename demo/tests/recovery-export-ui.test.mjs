import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
async function harness({aal='aal2',allowed=true}={}){
 const nodes=new Map(),requests=[];let result={format:'novatek-portable-recovery-v1',wrappedKey:'encrypted',payload:'encrypted'};
 const el=id=>{if(!nodes.has(id))nodes.set(id,{hidden:['export-section','download-area'].includes(id),value:'',events:{},addEventListener(type,fn){this.events[type]=fn}});return nodes.get(id)};
 const client={auth:{getUser:async()=>({data:{user:{email:'owner@example.test'}}}),mfa:{getAuthenticatorAssuranceLevel:async()=>({data:{currentLevel:aal}})}}};
 const context=vm.createContext({authClient:async()=>client,authHeaders:async()=>({Authorization:'Bearer fixture'}),document:{getElementById:el},setTimeout,clearTimeout,AbortController,Blob,Date,URL:{createObjectURL:()=> 'blob:encrypted-only',revokeObjectURL(){}},fetch:async(url,options)=>{requests.push({url,...options});return {ok:allowed,json:async()=>allowed?options.body?result:{}:{error:'Only the platform owner can manage hosting recovery'}}}});
 vm.runInContext(readFileSync(new URL('../dist/recovery-export.js',import.meta.url),'utf8').replace(/^import[^\n]*\n/,''),context);await new Promise(resolve=>setImmediate(resolve));
 return {el,requests,setResult:r=>result=r,submit:()=>el('export-form').events.submit({preventDefault(){}})};
}
test('recovery export blocks non-owner and unverified sessions',async()=>{
 for(const opts of [{aal:'aal1'},{allowed:false}]){const h=await harness(opts);assert.equal(h.el('export-section').hidden,true);await h.submit();assert.equal(h.requests.filter(r=>r.method==='POST').length,0)}
});
test('recovery export accepts public key only and downloads only a valid encrypted envelope',async()=>{
 const h=await harness();assert.equal(h.el('export-section').hidden,false);
 h.el('public-key').value='-----BEGIN PRIVATE KEY----- secret -----END PRIVATE KEY-----';await h.submit();assert.equal(h.requests.length,1);
 h.el('public-key').value='-----BEGIN PUBLIC KEY----- fixture -----END PUBLIC KEY-----';await h.submit();assert.equal(h.el('download-area').hidden,false);assert.equal(JSON.parse(h.requests.at(-1).body).action,'portable-bundle');
 h.setResult({archive:{plaintext:'must not download'}});await h.submit();assert.equal(h.el('download-area').hidden,true);assert.match(h.el('status').textContent,/did not return a valid encrypted backup/);
});
