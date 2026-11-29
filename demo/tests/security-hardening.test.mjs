import test from 'node:test';import assert from 'node:assert/strict';
import worker from '../worker/index.js';
import {secureResponse,readBoundedText,administrativeGuard} from '../worker/security-http.js';
import {clearAccountDevice} from '../dist/device-privacy.js';
import {screenUpload} from '../worker/upload-safety.js';
const request=(path,body,aal='aal1')=>new Request('https://example.test'+path,{method:body?'POST':'GET',headers:{Origin:'https://example.test','Content-Type':'application/json',Authorization:'Bearer e30.'+btoa(JSON.stringify({aal})).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_')+'.signature'},...(body?{body:JSON.stringify(body)}:{})});
const env={AUTH_MODE:'supabase',SUPABASE_URL:'https://test.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test'};
test('security headers apply to errors and preserve restrictive file download policy',()=>{
 const r=secureResponse(new Response('error',{status:403}),request('/api/test'));assert.equal(r.status,403);assert.equal(r.headers.get('X-Frame-Options'),'DENY');assert.equal(r.headers.get('Cache-Control'),'no-store');assert.match(r.headers.get('Strict-Transport-Security'),/31536000/);
 const file=secureResponse(new Response('file',{headers:{'Content-Security-Policy':"sandbox; default-src 'none'"}}),request('/api/portal-files'));assert.equal(file.headers.get('Content-Security-Policy'),"sandbox; default-src 'none'");
});
test('body reader stops chunked oversized input even without Content-Length',async()=>{
 const r=new Request('https://example.test/api',{method:'POST',body:new ReadableStream({start(c){c.enqueue(new Uint8Array(5));c.enqueue(new Uint8Array(5));c.close()}}),duplex:'half'});
 await assert.rejects(readBoundedText(r,6),e=>e.status===413);
 assert.equal(await readBoundedText(new Request('https://example.test',{method:'POST',body:'hello'}),5),'hello');
});
test('unset authentication never trusts legacy identity header',async()=>{
 const r=await worker.fetch(new Request('https://example.test/api/sync',{headers:{'oai-authenticated-user-email':'johnnyjeanbaptiste1@gmail.com'}}),{});assert.equal(r.status,401);
});
test('administrative writes require validated MFA; normal clock and portal actions remain available',async()=>{
 const original=globalThis.fetch;globalThis.fetch=async()=>new Response(JSON.stringify({id:'00000000-0000-4000-8000-000000000001',email_confirmed_at:'2026-09-29'}));
 try{
  assert.equal((await administrativeGuard(request('/api/team/seats',{action:'revoke'}),env)).status,403);
  assert.equal(await administrativeGuard(request('/api/team/seats',{action:'revoke'},'aal2'),env),null);
  assert.equal(await administrativeGuard(request('/api/people',{action:'clock.in'}),env),null);
  assert.equal((await administrativeGuard(request('/api/people',{action:'employee.save'}),env)).status,403);
  assert.equal(await administrativeGuard(request('/api/portal-files',{action:'upload'}),env),null);
  globalThis.fetch=async()=>new Response('{}',{status:401});assert.equal((await administrativeGuard(request('/api/team/seats',{},'aal2'),env)).status,401);
 }finally{globalThis.fetch=original}
});
test('logout deletes only the active account cache and not another account or demo',()=>{
 const storage=initial=>Object.assign({...initial},{getItem(k){return this[k]??null},setItem(k,v){this[k]=v},removeItem(k){delete this[k]}});
 const local=storage({'novatek-account:a:records':'private','novatek-account:b:records':'keep','novatek-fictional-demo:records':'keep','novatek-trusted-offline-v1':'trust'}),session=storage({'novatek-auth-session':'token','novatek-offline-session-v1':'identity'});
 clearAccountDevice(local,session,'a');assert.equal(local['novatek-account:a:records'],undefined);assert.equal(local['novatek-account:b:records'],'keep');assert.equal(local['novatek-fictional-demo:records'],'keep');assert.equal(session['novatek-auth-session'],undefined);assert.equal(local['novatek-trusted-offline-v1'],undefined);
});
test('upload screening blocks active evidence and fails closed when scanner is required or unavailable',async()=>{
 const bytes=s=>new TextEncoder().encode(s);await screenUpload({},bytes('%PDF-1.7 ordinary form'),'application/pdf');
 await assert.rejects(screenUpload({},bytes('%PDF-1.7 /Java#53cript (attack)'),'application/pdf'),e=>e.status===422);
 await assert.rejects(screenUpload({},bytes('%PDF-1.7 /EmbeddedFile'),'application/pdf',{fillable:true}));
 await assert.rejects(screenUpload({REQUIRE_UPLOAD_SCANNER:'true'},bytes('plain'),'text/plain'),e=>e.status===503);
 await assert.rejects(screenUpload({UPLOAD_SCANNER:{fetch:async()=>{throw Error('offline')}}},bytes('plain'),'text/plain'),e=>e.status===503);
 await screenUpload({UPLOAD_SCANNER:{fetch:async()=>new Response('{"clean":true}')}},bytes('plain'),'text/plain');
});
