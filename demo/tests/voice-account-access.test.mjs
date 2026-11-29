import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHmac} from 'node:crypto';
import {verifySignature,invoiceSummary} from '../worker/voice-core.mjs';
import {createVoiceSupportEndpoint} from '../worker/voice-service.mjs';
const key='test-only-fake-retell-key',origin='https://novatek.example';
const sign=(raw,at=Date.now())=>'v='+at+',d='+createHmac('sha256',key).update(raw+at).digest('hex');
function setup() {
  const sqlite=new DatabaseSync(':memory:');
  const db={prepare(sql){const statement=sqlite.prepare(sql);let args=[];return {bind(...values){args=values;return this},async run(){return {meta:{changes:Number(statement.run(...args).changes)}}},async first(){return statement.get(...args)||null},async all(){return {results:statement.all(...args)}}}}};
  const env={RETELL_ACCOUNT_ACCESS_ENABLED:'true',RETELL_API_KEY:key,RETELL_AGENT_ID:'agent_test',RETELL_INBOUND_NUMBER:'+18665762808',AUTH_MODE:'supabase',STRIPE_MODE:'live',DB:db};
  const endpoint=createVoiceSupportEndpoint({authenticatedUser:async req=>req.headers.get('X-Test-User')?{id:req.headers.get('X-Test-User')}:null,authenticationAssurance:req=>req.headers.get('X-Test-Aal'),accountEntitlement:()=>({unlimited:false}),environmentSubscription:async()=>({status:'active',plan:'growth',active:true})});
  const ui=(path,body={},user='alice',extra={})=>endpoint(new Request(origin+path,{method:'POST',headers:{'Content-Type':'application/json',Origin:origin,'X-Test-User':user,'X-Test-Aal':'aal2',...extra},body:JSON.stringify(body)}),env);
  const tool=(name,args={},callId='call_test',extra={})=>{const raw=JSON.stringify({name,args,call:{call_id:callId,agent_id:'agent_test'}});return endpoint(new Request(origin+'/api/voice/retell',{method:'POST',headers:{'Content-Type':'application/json','X-Retell-Signature':sign(raw),...extra},body:raw}),env)};
  return {sqlite,db,env,ui,tool,endpoint};
}
test('signature validates exact body and rejects stale, future, wrong and missing signatures',async()=>{
  const raw='{"test":1}';assert.equal(await verifySignature(raw,sign(raw),key),true);
  for(const sig of [null,'bad',sign(raw,Date.now()-301000),sign(raw,Date.now()+301000),sign('different')])assert.equal(await verifySignature(raw,sig,key),false);
  assert.equal(await verifySignature(raw+' ',sign(raw),key),false);
});
test('invoice projection excludes contacts, notes and payment credentials; filters failed and deleted payments',()=>{
  const workspace={businessProfile:{currency:'USD'},contacts:[{ssn:'private'}],invoices:[{id:'I1',status:'Sent',notes:'private',lines:[{qty:2,price:100}],tax:10,discount:20,due:'2026-10-10'}],payments:[{invoice:'I1',amount:20,card:'private'},{invoice:'I1',amount:50,status:'failed'},{invoice:'I1',amount:30,deletedAt:'date'}]};
  const result=invoiceSummary(workspace,'I1');assert.equal(result.total,198);assert.equal(result.remainingBalance,178);assert.equal(result.recordedPayments,20);assert.equal(JSON.stringify(result).includes('private'),false);assert.equal(invoiceSummary(workspace,'unknown'),null);
});
test('complete call authorization, tenant boundaries, idempotent ticket, revocation and expired access',async t=>{
  const oldFetch=globalThis.fetch;let active=true;
  globalThis.fetch=async url=>new Response(JSON.stringify({call_id:String(url).split('/').at(-1),agent_id:'agent_test',call_type:'phone_call',direction:'inbound',to_number:'+18665762808',call_status:active?'ongoing':'ended'}));
  t.after(()=>{globalThis.fetch=oldFetch});
  const {sqlite,db,env,ui,tool}=setup();t.after(()=>sqlite.close());
  assert.equal((await tool('get_subscription_status')).status,403);
  assert.equal((await tool('begin_account_access',{},'call_test',{'X-Retell-Signature':'bad'})).status,401);
  const started=await (await tool('begin_account_access')).json();assert.match(started.callCode,/^[A-F0-9]{12}$/);
  assert.equal((await ui('/api/voice/authorize',{code:started.callCode,consent:true},'alice',{'X-Test-Aal':'aal1'})).status,403);
  assert.equal((await ui('/api/voice/authorize',{code:started.callCode,consent:true},'alice',{Origin:'https://evil.example'})).status,403);
  assert.equal((await ui('/api/voice/authorize',{code:started.callCode,consent:true},'')).status,401);
  assert.equal((await ui('/api/voice/authorize',{code:started.callCode,consent:true})).status,200);
  assert.equal((await ui('/api/voice/authorize',{code:started.callCode,consent:true},'bob')).status,400);
  assert.equal((await (await tool('get_subscription_status')).json()).plan,'growth');
  sqlite.exec('CREATE TABLE novatek_workspace(id TEXT PRIMARY KEY,data TEXT,updated_at TEXT)');
  const ws=id=>JSON.stringify({invoices:[{id,status:'Sent',lines:[{qty:1,price:100}]}],payments:[]});
  sqlite.prepare('INSERT INTO novatek_workspace VALUES (?,?,?)').run('user:alice',ws('ALICE'),'today');
  sqlite.prepare('INSERT INTO novatek_workspace VALUES (?,?,?)').run('user:bob',ws('BOB'),'today');
  assert.equal((await tool('get_invoice_status',{invoice_id:'ALICE',user_id:'bob'})).status,200);
  assert.equal((await tool('get_invoice_status',{invoice_id:'BOB'})).status,404);
  const payload={subject:'Invoice help',summary:'Please explain the invoice workflow.',confirmed:true};
  const first=await (await tool('create_support_request',payload)).json();
  const retry=await (await tool('create_support_request',payload)).json();assert.equal(first.id,retry.id);
  assert.equal((await (await ui('/api/voice/my-requests',{},'bob')).json()).requests.length,0);
  assert.equal((await (await ui('/api/voice/my-requests')).json()).requests.length,1);
  assert.equal((await tool('get_subscription_status',{},'call_other')).status,403);
  active=false;assert.equal((await tool('get_subscription_status')).status,403);active=true;
  await ui('/api/voice/revoke');assert.equal((await tool('get_subscription_status')).status,403);
  db.prepare('UPDATE novatek_voice_sessions SET revoked=0,expires=0 WHERE call_id=?').bind('call_test').run();
  assert.equal((await tool('get_subscription_status')).status,403);
  env.RETELL_ACCOUNT_ACCESS_ENABLED='false';assert.equal((await tool('begin_account_access')).status,503);
});

test('language voice changes preserve call grants and reject unapproved agents or call contexts',async t=>{
  const {sqlite,env,ui,tool,endpoint}=setup();t.after(()=>sqlite.close());
  env.RETELL_FRENCH_AGENT_ID='agent_french';
  let liveAgent='agent_test',direction='inbound',number=env.RETELL_INBOUND_NUMBER,callStatus='ongoing';
  const oldFetch=globalThis.fetch;t.after(()=>{globalThis.fetch=oldFetch});
  globalThis.fetch=async()=>new Response(JSON.stringify({call_id:'call_test',agent_id:liveAgent,call_type:'phone_call',direction,to_number:number,call_status:callStatus}));
  const branch=async(agent,name='get_subscription_status')=>{
    const raw=JSON.stringify({name,args:{},call:{call_id:'call_test',agent_id:agent}});
    return endpoint(new Request(origin+'/api/voice/retell',{method:'POST',headers:{'Content-Type':'application/json','X-Retell-Signature':sign(raw)},body:raw}),env);
  };
  assert.equal((await branch('agent_french')).status,403);
  const started=await (await tool('begin_account_access')).json();
  liveAgent='agent_french';
  assert.equal((await ui('/api/voice/authorize',{code:started.callCode,consent:true})).status,200);
  assert.equal((await branch('agent_french')).status,200);
  liveAgent='agent_test';assert.equal((await branch('agent_french')).status,200);
  assert.equal((await branch('agent_other')).status,400);
  liveAgent='agent_other';assert.equal((await branch('agent_test')).status,403);
  liveAgent='agent_test';direction='outbound';assert.equal((await branch('agent_french')).status,403);
  direction='inbound';number='+15555555555';assert.equal((await branch('agent_french')).status,403);
  number=env.RETELL_INBOUND_NUMBER;callStatus='ended';assert.equal((await branch('agent_french')).status,403);
  callStatus='ongoing';await ui('/api/voice/revoke');assert.equal((await branch('agent_french')).status,403);
  delete env.RETELL_FRENCH_AGENT_ID;assert.equal((await branch('agent_french')).status,400);
});
