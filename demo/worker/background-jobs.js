import {refreshOperations} from './operations-monitor.js';
import {runWorkflowSchedule} from './customer-workflows.js';
import {processOutbox} from './message-delivery.js';
import {processBillingEmails} from './billing-email.js';
const reply=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
export async function jobsSchema(db){
 await db.prepare('CREATE TABLE IF NOT EXISTS novatek_job_runs(id TEXT PRIMARY KEY,kind TEXT NOT NULL,started INTEGER NOT NULL,finished INTEGER,status TEXT NOT NULL,result TEXT NOT NULL)').run();
 await db.prepare('CREATE TABLE IF NOT EXISTS novatek_job_lock(id TEXT PRIMARY KEY,token TEXT NOT NULL,expires INTEGER NOT NULL)').run();
}
export async function schedulerStatus(db,now=Date.now()){
 if(!db)return {healthy:false,last:null};
 await jobsSchema(db);
 const last=await db.prepare("SELECT started,finished,status FROM novatek_job_runs WHERE kind='timer' ORDER BY started DESC LIMIT 1").first();
 return {healthy:!!last&&last.status==='Completed'&&last.finished>=now-15*60000,last:last||null,expectedIntervalMinutes:5};
}
export async function runBackgroundJobs(env,{now=Date.now(),kind='timer'}={}){
 if(!env.DB)throw Error('Storage unavailable');
 const db=env.DB;await jobsSchema(db);
 const token=crypto.randomUUID(),id=kind+':'+Math.floor(now/300000);
 const claim=await db.prepare("INSERT INTO novatek_job_lock(id,token,expires) VALUES ('background',?,?) ON CONFLICT(id) DO UPDATE SET token=excluded.token,expires=excluded.expires WHERE novatek_job_lock.expires<=?").bind(token,now+240000,now).run();
 if(claim.meta.changes!==1)return {status:'Busy'};
 try{
  const existing=await db.prepare('SELECT status FROM novatek_job_runs WHERE id=?').bind(id).first();
  if(existing)return {status:'Already checked'};
  // An interrupted invocation is visible and is never labelled successful.
  await db.prepare("UPDATE novatek_job_runs SET status='Interrupted',finished=? WHERE status='Running' AND started<?").bind(now,now-240000).run();
  await db.prepare("INSERT INTO novatek_job_runs VALUES (?,?,?,NULL,'Running','{}')").bind(id,kind,now).run();
  const result={workflows:null,outbox:'Disabled'};let failed=false;
  if(env.BILLING_EMAIL_ENABLED==='true'){try{result.billingEmails=await processBillingEmails(env)}catch{failed=true;result.billingEmails={error:'Billing email check failed'}}}
  try{result.workflows=await runWorkflowSchedule(env);if(result.workflows?.failed)failed=true}catch{failed=true;result.workflows={error:'Workflow evaluation failed; retry on the next scheduled run.'}}
  if(env.OUTBOX_SCHEDULER_ENABLED==='true'){
   try{for(let n=0;n<5;n++)await processOutbox(env);result.outbox='Checked; existing sending restrictions remain enforced'}catch{failed=true;result.outbox='Failed; review delivery history'}
  }
  const finished=Date.now(),status=failed?'Failed':'Completed';
  await db.prepare('UPDATE novatek_job_runs SET status=?,finished=?,result=? WHERE id=?').bind(status,finished,JSON.stringify(result),id).run();
  await db.prepare('DELETE FROM novatek_job_runs WHERE started<?').bind(now-30*86400000).run();
  try{await refreshOperations(env,finished)}catch{console.error('Operational monitoring check failed')}
  return {status,started:now,finished,...result};
 }finally{await db.prepare("DELETE FROM novatek_job_lock WHERE id='background' AND token=?").bind(token).run()}
}
export async function backgroundEndpoint(request,env){
 if(request.method!=='POST')return reply({error:'Method not allowed'},405);
 if(env.BACKGROUND_JOBS_ENABLED!=='true'||!/^([a-f0-9]{64})$/.test(env.SCHEDULER_TOKEN_SHA256||''))return reply({error:'Scheduler not configured'},503);
 const bearer=request.headers.get('Authorization')||'';
 if(!/^Bearer [a-f0-9]{64}$/.test(bearer))return reply({error:'Unauthorized'},401);
 const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(bearer.slice(7))));
 const actual=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');let mismatch=0;
 for(let n=0;n<64;n++)mismatch|=actual.charCodeAt(n)^env.SCHEDULER_TOKEN_SHA256.charCodeAt(n);
 if(mismatch)return reply({error:'Unauthorized'},401);
 if(Number(request.headers.get('Content-Length')||0)>1024)return reply({error:'Request too large'},413);
 try{const result=await runBackgroundJobs(env);return reply(result,result.status==='Failed'?503:200)}catch{return reply({error:'Background check failed; no success confirmed'},503)}
}
