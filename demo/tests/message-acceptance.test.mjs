import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {deliverySchema,processOutbox,deliveryEndpoint} from '../worker/message-delivery.js';

const owner='00000000-0000-4000-8000-000000000001';
const other='00000000-0000-4000-8000-000000000002';
function setup(){
 const sqlite=new DatabaseSync(':memory:');sqlite.exec('CREATE TABLE novatek_profiles(user_id TEXT PRIMARY KEY,data TEXT)');sqlite.prepare('INSERT INTO novatek_profiles VALUES (?,?)').run(owner,JSON.stringify({email:'business@example.test'}));
 const DB={prepare(sql){return {args:[],bind(...args){this.args=args;return this},async run(){return {meta:{changes:Number(sqlite.prepare(sql).run(...this.args).changes)}}},async first(){return sqlite.prepare(sql).get(...this.args)}}}};
 return {DB,EMAIL_DELIVERY_ENABLED:'true',EMAIL_FROM:'info@novatekbusinesssolutions.com',EMAIL_TEST_RECIPIENTS:'test@example.test',RESEND_API_KEY:'mock-only',AUTH_MODE:'supabase',SUPABASE_URL:'https://unit-test.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test',NOVATEK_OWNER_USER_ID:owner,METERED_OWNER_TEST_ENABLED:'true',OUTBOX_SCHEDULER_ENABLED:'true'};
}
function request(path,body,token='owner'){
 return new Request('https://preview.example/api/messages/'+path,{method:body?'POST':'GET',headers:{Origin:'https://preview.example','Content-Type':'application/json',Authorization:'Bearer '+token},...(body?{body:JSON.stringify(body)}:{})});
}
const message={requestId:'acceptance-message-0001',channel:'Email',recipient:'test@example.test',subject:'Rappel de rendez-vous',body:'Bonjour, votre rendez-vous est confirmé.\n\nCordialement,\nTest Owner\nFictional Business',consent:true};
function fakeTransport(send){return async(url,options)=>url.endsWith('/auth/v1/user')?new Response(JSON.stringify({id:options.headers.Authorization==='Bearer other'?other:owner,email_confirmed_at:'2026-09-24',email:'test@example.test'})):send(url,options)}

test('scheduled message can be canceled only by its owner and is never sent afterward',async()=>{
 const env=setup(),original=globalThis.fetch;let sends=0;
 globalThis.fetch=fakeTransport(async()=>{sends++;return new Response('{"id":"provider-1"}')});
 try{
  const response=await deliveryEndpoint(request('send',{...message,sendAt:new Date(Date.now()+3600000).toISOString()}),env);
  assert.equal(response.status,200);const queued=await response.json();assert.equal(queued.status,'queued');assert.equal(sends,0);
  assert.equal((await deliveryEndpoint(request('status?id='+queued.id,undefined,'other'),env)).status,404);
  assert.equal((await deliveryEndpoint(request('cancel',{id:queued.id},'other'),env)).status,409);
  assert.equal((await deliveryEndpoint(request('cancel',{id:queued.id}),env)).status,200);
  await env.DB.prepare('UPDATE novatek_delivery SET due=0 WHERE id=?').bind(queued.id).run();await processOutbox(env);
  assert.equal(sends,0);assert.equal((await env.DB.prepare('SELECT status FROM novatek_delivery WHERE id=?').bind(queued.id).first()).status,'canceled');
 }finally{globalThis.fetch=original}
});

test('duplicate submission sends once, preserves message language/signature, rejects changed content',async()=>{
 const env=setup(),original=globalThis.fetch;let sends=0,payload;
 globalThis.fetch=fakeTransport(async(_url,options)=>{sends++;payload=JSON.parse(options.body);return new Response('{"id":"provider-2"}')});
 try{
  const first=await deliveryEndpoint(request('send',message),env);assert.equal(first.status,200);assert.equal((await first.json()).status,'accepted');
  assert.equal((await deliveryEndpoint(request('send',message),env)).status,200);assert.equal(sends,1);assert.equal(payload.text,message.body);
  assert.equal((await deliveryEndpoint(request('send',{...message,body:'Changed'}),env)).status,409);
 }finally{globalThis.fetch=original}
});

test('provider failures and ambiguous timeouts are visible and never automatically resent',async()=>{
 for(const [kind,expected] of [['rejected','failed'],['timeout','uncertain']]){
  const env=setup(),original=globalThis.fetch;let sends=0;
  globalThis.fetch=fakeTransport(async()=>{sends++;if(kind==='timeout')throw Error('Timeout');return new Response('{"error":"rejected"}',{status:429})});
  try{
   const response=await deliveryEndpoint(request('send',message),env);const result=await response.json();assert.equal(result.status,expected);assert.ok(result.error);
   await processOutbox(env);await deliveryEndpoint(request('send',message),env);assert.equal(sends,1);
  }finally{globalThis.fetch=original}
 }
});

test('suppression and test recipient restrictions prevent transport calls',async()=>{
 const env=setup(),original=globalThis.fetch;let sends=0;
 globalThis.fetch=fakeTransport(async()=>{sends++;return new Response('{"id":"unexpected"}')});
 try{
  await deliverySchema(env.DB);await env.DB.prepare('INSERT INTO novatek_email_suppression(recipient,reason) VALUES (?,?)').bind(message.recipient,'opt-out').run();
  assert.equal((await(await deliveryEndpoint(request('send',message),env)).json()).status,'blocked');
  assert.equal((await deliveryEndpoint(request('send',{...message,recipient:'not-approved@example.test'}),env)).status,403);assert.equal(sends,0);
 }finally{globalThis.fetch=original}
});
