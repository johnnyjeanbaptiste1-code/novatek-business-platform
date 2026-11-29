import test from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {restoreBundle} from '../recovery/restore-check.mjs';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {deliveryEndpoint,deliverySchema,processOutbox} from '../worker/message-delivery.js';
import {audienceReview,personalize,smsSegments} from '../dist/campaign-model.js';
import {communicationSettingsEndpoint,publicUnsubscribe,commHash,attachmentPayload,communicationSchema,senderFor} from '../worker/communication-service.js';
import {mobileWebhook,verifyMobileSignature} from '../worker/communication-mobile.js';
import {captureRecoveryBundle} from '../worker/hosting-recovery.js';
const owner='00000000-0000-4000-8000-000000000001',other='00000000-0000-4000-8000-000000000002';
function setup(){
 const sql=new DatabaseSync(':memory:');
 const DB={prepare(text){return{args:[],bind(...args){this.args=args;return this},async run(){return /^SELECT/i.test(text)?{results:sql.prepare(text).all(...this.args)}:{meta:{changes:Number(sql.prepare(text).run(...this.args).changes)}}},async first(){return sql.prepare(text).get(...this.args)},async all(){return {results:sql.prepare(text).all(...this.args)}}}},async batch(items){sql.exec('BEGIN');try{const result=[];for(const item of items)result.push(await item.run());sql.exec('COMMIT');return result}catch(e){sql.exec('ROLLBACK');throw e}}};
 sql.exec('CREATE TABLE novatek_workspace(id TEXT PRIMARY KEY,data TEXT); CREATE TABLE novatek_job_runs(kind TEXT,status TEXT,started INTEGER,finished INTEGER)');
 sql.prepare('INSERT INTO novatek_job_runs VALUES (?,?,?,?)').run('timer','Completed',Date.now(),Date.now());
 const contacts=[{id:'a',name:'Alex',email:'alex@example.test'},{id:'b',name:'Bea',email:'bea@example.test'}];
 const save=()=>sql.prepare('INSERT OR REPLACE INTO novatek_workspace VALUES (?,?)').run('user:'+owner,JSON.stringify({businessProfile:{name:'Fictional business',email:'replies@example.test'},contacts}));save();
 const sent=[];
 const env={COMMUNICATION_PRICING:JSON.stringify({Email:{verified:true,unitMicros:0,currency:'USD'}}),DB,AUTH_MODE:'supabase',SUPABASE_URL:'https://unit-test.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test',NOVATEK_OWNER_USER_ID:owner,OWNER_EMAIL_ENABLED:'true',METERED_OWNER_TEST_ENABLED:'true',EMAIL_DELIVERY_ENABLED:'true',EMAIL_FROM:'info@novatekbusinesssolutions.com',BULK_EMAIL_ENABLED:'true',BACKGROUND_JOBS_ENABLED:'true',OUTBOX_SCHEDULER_ENABLED:'true',SEND_EMAIL:async m=>{sent.push(m);return {id:'provider-'+sent.length}}};
 const payload={requestId:'campaign-request-00001',purpose:'service',consent:true,items:contacts.map(c=>({requestId:'message-request-0000'+c.id,contactId:c.id,recipient:c.email,subject:'Appointment notice',body:'Your requested appointment is confirmed.'}))};
 return {env,sql,contacts,save,sent,payload};
}
function req(path,body,user='owner',origin='https://example.test'){
 return new Request('https://example.test/api/messages/'+path,{method:body?'POST':'GET',headers:{Origin:origin,Authorization:'Bearer '+user,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
}
async function scenario(fn){const old=globalThis.fetch;globalThis.fetch=async(url,opts)=>{assert.ok(url.endsWith('/auth/v1/user'),'No real provider/network calls');return new Response(JSON.stringify({id:opts.headers.Authorization==='Bearer other'?other:owner,email:'owner@example.test',email_confirmed_at:'2026-01-01'}))};try{await fn()}finally{globalThis.fetch=old}}
async function reviewed(s){const r=await deliveryEndpoint(req('campaigns/review',s.payload),s.env);assert.equal(r.status,200);const data=await r.json();assert.equal(data.ready,true,data.reason);return {...s.payload,reviewFingerprint:data.reviewFingerprint}}

test('audiences filter employees, groups, duplicate preferences and marketing consent',()=>{
 const people=[{id:'a',kind:'contact',name:'Alex A',email:'a@example.test',preferences:{Email:{marketing:true}}},{id:'b',kind:'employee',email:'b@example.test'},{id:'c',kind:'contact',email:'a@example.test',preferredChannel:'SMS'}];
 assert.equal(audienceReview(people).recipients.length,0);assert.deepEqual(audienceReview(people,{audience:'employees'}).recipients.map(p=>p.key),['employee:b']);
 assert.equal(audienceReview(people,{purpose:'marketing',audience:'employees'}).recipients.length,0);
 assert.equal(audienceReview(people.slice(0,2),{audience:'group',groupMembers:['contact:a'],purpose:'marketing'}).recipients.length,1);
 assert.equal(personalize('Hi {first_name}, {business}',people[0],'Fictional shop'),'Hi Alex, Fictional shop');assert.equal(smsSegments('A'.repeat(161)),2);assert.equal(smsSegments('🙂'.repeat(36)),2);
});
test('unknown or paid pricing cannot queue, and business controls are isolated and enforced atomically',()=>scenario(async()=>{
 const s=setup();delete s.env.COMMUNICATION_PRICING;let r=await(await deliveryEndpoint(req('campaigns/review',s.payload),s.env)).json();assert.equal(r.ready,false);assert.equal(r.price.estimatedMicros,null);
 s.env.COMMUNICATION_PRICING=JSON.stringify({Email:{verified:true,unitMicros:1,currency:'USD'}});r=await(await deliveryEndpoint(req('campaigns/review',s.payload),s.env)).json();assert.equal(r.ready,false);assert.match(r.reason,/zero-spend/);
 s.env.COMMUNICATION_PRICING=JSON.stringify({Email:{verified:true,unitMicros:0,currency:'USD'}});await deliveryEndpoint(req('communications/settings',{action:'limits',daily:1,monthly:1}),s.env);r=await(await deliveryEndpoint(req('campaigns/review',s.payload),s.env)).json();assert.equal(r.ready,false);assert.equal(r.businessAllowance.remaining,1);
 const foreign=await(await deliveryEndpoint(req('communications/settings',undefined,'other'),s.env)).json();assert.equal(foreign.allowance.dailyLimit,20);assert.equal(foreign.people.length,0);
 assert.equal((await deliveryEndpoint(req('communications/settings',{action:'limits',daily:100,monthly:1000}),s.env)).status,400);
}));
test('marketing requires recorded per-channel consent; unsubscribe is scanner-safe and tenant scoped',()=>scenario(async()=>{
 const s=setup();s.payload.purpose='marketing';await deliverySchema(s.env.DB);const workspace=JSON.parse(s.sql.prepare('SELECT data FROM novatek_workspace').get().data);workspace.businessProfile.address='123 Fictional St';s.sql.prepare('UPDATE novatek_workspace SET data=?').run(JSON.stringify(workspace));
 for(const c of s.contacts){const response=await deliveryEndpoint(req('communications/settings',{action:'preferences',person:'contact:'+c.id,channel:'Email',allowed:true,marketing:true,source:'Unit test consent record'}),s.env);assert.equal(response.status,200)}
 const payload=await reviewed(s),queue=await(await deliveryEndpoint(req('campaigns/enqueue',payload),s.env)).json(),meta=JSON.parse(s.sql.prepare('SELECT data FROM novatek_comm_delivery_meta WHERE delivery_id=?').get(queue.messages[0].id).data);
 assert.equal((await publicUnsubscribe(new Request(meta.unsubscribeUrl),s.env)).status,200);assert.equal(s.sql.prepare('SELECT count(*) AS n FROM novatek_comm_optouts').get().n,0);
 assert.equal((await publicUnsubscribe(new Request(meta.unsubscribeUrl,{method:'POST'}),s.env)).status,200);await processOutbox(s.env);await processOutbox(s.env);assert.equal(s.sent.length,1);assert.ok(s.sent[0].headers['List-Unsubscribe-Post']);assert.match(s.sent[0].body,/123 Fictional St/);
 assert.equal(s.sql.prepare('SELECT owner FROM novatek_comm_optouts').get().owner,owner);assert.equal((await publicUnsubscribe(new Request(meta.unsubscribeUrl+'x'),s.env)).status,400);
}));
test('test delivery can only target verified account and is counted; scheduling cancellation sends nothing',()=>scenario(async()=>{
 const s=setup();s.payload.items=s.payload.items.slice(0,1);const result=await(await deliveryEndpoint(req('campaigns/test',s.payload),s.env)).json();assert.equal(result.messages[0].recipient,'owner@example.test');await processOutbox(s.env);assert.equal(s.sent[0].recipient,'owner@example.test');assert.match(s.sent[0].subject,/TEST/);
 s.payload.requestId='scheduled-request-0001';s.payload.items[0].requestId='scheduled-message-0001';s.payload.sendAt=new Date(Date.now()+3600000).toISOString();const payload=await reviewed(s),queued=await(await deliveryEndpoint(req('campaigns/enqueue',payload),s.env)).json();await processOutbox(s.env);assert.equal(s.sent.length,1);await deliveryEndpoint(req('campaigns/cancel',{id:queued.id}),s.env);s.sql.exec('UPDATE novatek_delivery SET due=0');await processOutbox(s.env);assert.equal(s.sent.length,1);
}));
test('sending day cap rechecks a lowered business allowance before dispatch',()=>scenario(async()=>{
 const s=setup(),payload=await reviewed(s);await deliveryEndpoint(req('campaigns/enqueue',payload),s.env);await deliveryEndpoint(req('communications/settings',{action:'limits',daily:1,monthly:20}),s.env);await processOutbox(s.env);await processOutbox(s.env);assert.equal(s.sent.length,1);assert.equal(s.sql.prepare("SELECT count(*) AS n FROM novatek_delivery WHERE status='blocked'").get().n,1);
}));
test('saved groups, preferences and sending history reject other businesses',()=>scenario(async()=>{
 const s=setup(),id=crypto.randomUUID();await deliverySchema(s.env.DB);
 assert.equal((await deliveryEndpoint(req('communications/settings',{action:'group',id,name:'Customers',members:['contact:a']}),s.env)).status,200);
 assert.equal((await deliveryEndpoint(req('communications/settings',{action:'group',id,name:'Other',members:['contact:a']},'other'),s.env)).status,400);
 assert.equal((await deliveryEndpoint(req('communications/settings',{action:'preferences',person:'contact:a',channel:'SMS',allowed:true,marketing:true,source:'Consent'},'other'),s.env)).status,400);
 const payload=await reviewed(s);await deliveryEndpoint(req('campaigns/enqueue',payload),s.env);
 const own=await(await deliveryEndpoint(req('communications/history?search=alex'),s.env)).json();assert.equal(own.messages.length,1);assert.equal(own.messages[0].recipient,'alex@example.test');assert.equal(JSON.stringify(own).includes('unsubscribeUrl'),false);
 const foreign=await(await deliveryEndpoint(req('communications/history',undefined,'other'),s.env)).json();assert.equal(foreign.messages.length,0);
}));
test('attachments are encrypted, tenant bound, screened and included in recovery',()=>scenario(async()=>{
 const s=setup(),objects=new Map();s.env.CASE_VAULT_KEY='ab'.repeat(32);s.env.CASE_FILES={put:async(k,v)=>objects.set(k,v),get:async k=>objects.has(k)?{text:async()=>objects.get(k)}:null,delete:async k=>objects.delete(k)};
 const upload={action:'attachment',name:'sample.pdf',mime:'application/pdf',data:btoa('%PDF-1.4\nSample data\n%%EOF')};let response=await deliveryEndpoint(req('communications/settings',upload),s.env);assert.equal(response.status,200);const asset=await response.json();assert.equal(objects.size,1);assert.equal([...objects.values()][0].includes(upload.data),false);
 assert.equal((await attachmentPayload(s.env,owner,[asset.id]))[0].content,upload.data);await assert.rejects(attachmentPayload(s.env,other,[asset.id]));
 assert.equal((await deliveryEndpoint(req('communications/settings',{...upload,data:btoa('%PDF-1.4\n/JavaScript unsafe')}),s.env)).status,422);
 const backup=await captureRecoveryBundle(s.env);assert.equal(backup.archive.objects[0].table,'novatek_comm_assets');assert.match(backup.archive.objects[0].context,/:communication:/);const directory=fs.mkdtempSync(path.join(os.tmpdir(),'novatek-communications-restore-'));const restored=await restoreBundle(backup,path.join(directory,'restored'),s.env.CASE_VAULT_KEY);assert.equal(restored.objects,1);assert.equal(restored.encryptedObjectsVerified,true);
 s.payload.attachments=[asset.id];const payload=await reviewed(s);await deliveryEndpoint(req('campaigns/enqueue',payload),s.env);
 assert.equal((await deliveryEndpoint(req('communications/settings',{action:'delete-attachment',id:asset.id}),s.env)).status,409);await processOutbox(s.env);assert.equal(s.sent[0].attachments[0].filename,'sample.pdf');
 assert.equal((await deliveryEndpoint(req('communications/settings',{action:'rename-attachment',id:asset.id,name:'other.pdf'},'other'),s.env)).status,404);
}));
async function signedMobile(url,values,token){const params=new URLSearchParams(values),text=url+[...params.keys()].sort().map(k=>k+params.get(k)).join(''),key=await crypto.subtle.importKey('raw',new TextEncoder().encode(token),{name:'HMAC',hash:'SHA-1'},false,['sign']),sig=btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(text)))));return new Request(url,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded','X-Twilio-Signature':sig},body:params.toString()})}
test('SMS STOP requires a signed event and unique business sender; replay remains idempotent',async()=>{
 const s=setup();await deliverySchema(s.env.DB);s.env.TWILIO_AUTH_TOKEN='fictional-token';s.env.TWILIO_ACCOUNT_SID='ACfictional';s.env.COMMUNICATION_SENDERS=JSON.stringify({[owner]:{SMS:{address:'+15555550123',approved:true}}});
 const url='https://demo.novatekbusinesssolutions.com/api/messages/mobile/inbound',values={AccountSid:'ACfictional',From:'+15555550124',To:'+15555550123',Body:'STOP',MessageSid:'SMfictional'};
 const r=await signedMobile(url,values,s.env.TWILIO_AUTH_TOKEN);assert.equal((await mobileWebhook(r.clone(),s.env)).status,200);assert.equal((await mobileWebhook(r.clone(),s.env)).status,200);assert.equal(s.sql.prepare('SELECT count(*) AS n FROM novatek_comm_optouts').get().n,1);
 const bad=new Request(url,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded','X-Twilio-Signature':'invalid'},body:new URLSearchParams(values)});assert.equal((await mobileWebhook(bad,s.env)).status,403);
 s.env.COMMUNICATION_SENDERS=JSON.stringify({[owner]:{SMS:{address:'+15555550123',approved:true}},[other]:{SMS:{address:'+15555550123',approved:true}}});assert.equal(senderFor(s.env,owner,'SMS'),null);assert.equal((await mobileWebhook(r.clone(),s.env)).status,409);
});
