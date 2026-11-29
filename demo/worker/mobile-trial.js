import {meteredAllowed,meteredDenied} from './service-access.js';
import {authenticatedUser,accountEntitlement} from './auth.js';
export const trialAccount=(globalThis.process?.env?.TWILIO_TRIAL_ACCOUNT_SID)||'AC_TRIAL_ACCOUNT_SID_NOT_SET';
export const trialRecipient='+19546098414';
export const trialSender='+17372324091';
export const trialTemplate='HXfe5ab5f00277942d4d4200328b4d403c';
export const trialText='Reminder: Appt Tue Oct 29, 3:00 PM. Reply C to confirm or R to reschedule. Test message from Twilio.';
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
export async function mobileSchema(db){
 await db.prepare('CREATE TABLE IF NOT EXISTS novatek_mobile_trial (id TEXT PRIMARY KEY,user_id TEXT NOT NULL,status TEXT NOT NULL,provider_id TEXT,created INTEGER NOT NULL,error TEXT)').run();
 await db.prepare('CREATE TABLE IF NOT EXISTS novatek_mobile_budget(day TEXT PRIMARY KEY,used INTEGER NOT NULL DEFAULT 0)').run();
}
export async function mobileTrial(request,env){
 const user=await authenticatedUser(request,env);
 if(!user)return json({error:'Sign in to test messaging.'},401);
 if(!accountEntitlement(user,env).unlimited)return json({error:'Messaging connection tests are owner-only.'},403);
 if(!env.DB)return json({error:'Test storage unavailable.'},503);
 const url=new URL(request.url),connected=meteredAllowed(env,user.id)&&typeof env.MOBILE_TRIAL_SEND==='function';
 if(url.pathname.endsWith('/config')&&request.method==='GET')return json({connected,channel:'WhatsApp',recipient:trialRecipient,body:trialText,limit:5,mode:'fixed-trial-template'});
 await mobileSchema(env.DB);
 if(url.pathname.endsWith('/status')&&request.method==='GET'){
  const row=await env.DB.prepare('SELECT * FROM novatek_mobile_trial WHERE id=? AND user_id=?').bind(url.searchParams.get('id')||'',user.id).first();
  if(!row)return json({error:'Test message not found.'},404);
  if(meteredAllowed(env,user.id)&&row.provider_id&&env.MOBILE_TRIAL_STATUS&&!['delivered','read','failed','undelivered'].includes(row.status)){
   try{const result=await env.MOBILE_TRIAL_STATUS(row.provider_id);row.status=result.status;row.error=result.error||null;await env.DB.prepare('UPDATE novatek_mobile_trial SET status=?,error=? WHERE id=?').bind(row.status,row.error,row.id).run()}catch{return json({id:row.id,status:row.status,error:'Unable to refresh delivery. No new message sent.'})}
  }
  return json({id:row.id,status:row.status,error:row.error});
 }
 if(url.pathname!=='/api/mobile-trial/send'||request.method!=='POST')return json({error:'Not found.'},404);
 if(request.headers.get('Origin')!==url.origin)return json({error:'Invalid origin.'},403);
 if(!request.headers.get('Content-Type')?.includes('application/json'))return json({error:'Expected JSON.'},415);
 if(!meteredAllowed(env,user.id))return meteredDenied();if(!connected)return json({error:'Connect the trial messaging credential first.'},503);
 const raw=await request.text();if(raw.length>1000)return json({error:'Request too large.'},413);
 let body;try{body=JSON.parse(raw)}catch{return json({error:'Invalid request.'},400)}
 if(!body||Object.keys(body).some(k=>!['requestId','consent'].includes(k))||body.consent!==true||!/^[-a-zA-Z0-9]{16,64}$/.test(body.requestId||''))return json({error:'Review the fixed test message and confirm permission.'},400);
 const id=user.id+':'+body.requestId;
 const previous=await env.DB.prepare('SELECT id,status,error FROM novatek_mobile_trial WHERE id=?').bind(id).first();if(previous)return json(previous);
 const day=new Date().toISOString().slice(0,10);await env.DB.prepare('INSERT OR IGNORE INTO novatek_mobile_budget(day) VALUES (?)').bind(day).run();
 const budget=await env.DB.prepare('UPDATE novatek_mobile_budget SET used=used+1 WHERE day=? AND used<5').bind(day).run();if(!budget.meta.changes)return json({error:'The daily limit of five connection tests has been reached.'},429);
 const claim=await env.DB.prepare("INSERT OR IGNORE INTO novatek_mobile_trial(id,user_id,status,created) VALUES (?,?,'sending',?)").bind(id,user.id,Date.now()).run();
 if(!claim.meta.changes)return json(await env.DB.prepare('SELECT id,status,error FROM novatek_mobile_trial WHERE id=?').bind(id).first());
 try{
  const result=await env.MOBILE_TRIAL_SEND();
  await env.DB.prepare('UPDATE novatek_mobile_trial SET status=?,provider_id=?,error=? WHERE id=?').bind(result.status,result.id||null,result.error||null,id).run();
 }catch{
  // No automatic retries: the provider may have accepted a timed-out request.
  await env.DB.prepare("UPDATE novatek_mobile_trial SET status='uncertain',error=? WHERE id=?").bind('Check delivery history before starting another test.',id).run();
 }
 return json(await env.DB.prepare('SELECT id,status,error FROM novatek_mobile_trial WHERE id=?').bind(id).first());
}
