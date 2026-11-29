import {audienceReview,channels,personKey,estimateCampaign,phoneAddress} from '../dist/campaign-model.js';
import {businessBranding} from './business-branding.js';
import {customerReplyAddress} from './customer-reply-address.js';
import {seal,unseal,vaultReady,from64} from './private-cases.js';
import {screenUpload} from './upload-safety.js';
export const commJson=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
export const commHash=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))).map(x=>x.toString(16).padStart(2,'0')).join('');
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status})};
const config=(env,key)=>{try{return JSON.parse(env[key]||'{}')}catch{return {}}};
export const publicCommOrigin=env=>['https://demo.novatekbusinesssolutions.com','https://novatek-business-demo-jb.johnnyjeanbaptiste1.chatgpt.site'].includes(env.COMMUNICATION_PUBLIC_ORIGIN)?env.COMMUNICATION_PUBLIC_ORIGIN:'https://demo.novatekbusinesssolutions.com';
export const channelRate=(env,channel)=>config(env,'COMMUNICATION_PRICING')[channel];
export const senderFor=(env,owner,channel)=>{const all=config(env,'COMMUNICATION_SENDERS'),sender=all[owner]?.[channel];return sender&&Object.values(all).filter(v=>v?.[channel]?.address===sender.address).length===1?sender:null};
export async function communicationSchema(db){
 for(const sql of [
 'CREATE TABLE IF NOT EXISTS novatek_comm_preferences(owner TEXT NOT NULL,person TEXT NOT NULL,channel TEXT NOT NULL,allowed INTEGER NOT NULL,marketing INTEGER NOT NULL,source TEXT NOT NULL,updated INTEGER NOT NULL,PRIMARY KEY(owner,person,channel))',
 'CREATE TABLE IF NOT EXISTS novatek_comm_groups(owner TEXT NOT NULL,id TEXT NOT NULL,name TEXT NOT NULL,members TEXT NOT NULL,PRIMARY KEY(owner,id))',
 'CREATE TABLE IF NOT EXISTS novatek_comm_optouts(owner TEXT NOT NULL,channel TEXT NOT NULL,recipient TEXT NOT NULL,reason TEXT NOT NULL,updated INTEGER NOT NULL,PRIMARY KEY(owner,channel,recipient))',
 'CREATE TABLE IF NOT EXISTS novatek_comm_unsubscribe(token_hash TEXT PRIMARY KEY,owner TEXT NOT NULL,recipient TEXT NOT NULL,created INTEGER NOT NULL)',
 'CREATE TABLE IF NOT EXISTS novatek_comm_assets(id TEXT PRIMARY KEY,owner TEXT NOT NULL,name TEXT NOT NULL,mime TEXT NOT NULL,size INTEGER NOT NULL,object_key TEXT NOT NULL,created INTEGER NOT NULL)',
 'CREATE TABLE IF NOT EXISTS novatek_comm_delivery_meta(delivery_id TEXT PRIMARY KEY,data TEXT NOT NULL)',
 'CREATE TABLE IF NOT EXISTS novatek_comm_business_budget(owner TEXT NOT NULL,period TEXT NOT NULL,used INTEGER NOT NULL DEFAULT 0,cost_micros INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(owner,period))',
 'CREATE TABLE IF NOT EXISTS novatek_comm_budget_guards(id TEXT PRIMARY KEY,ok INTEGER NOT NULL CHECK(ok=1))',
 'CREATE TABLE IF NOT EXISTS novatek_comm_dispatch_budget(owner TEXT NOT NULL,period TEXT NOT NULL,used INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(owner,period))',
 'CREATE TABLE IF NOT EXISTS novatek_comm_mobile_events(id TEXT PRIMARY KEY,created INTEGER NOT NULL)',
 'CREATE TABLE IF NOT EXISTS novatek_comm_controls(owner TEXT PRIMARY KEY,daily_limit INTEGER NOT NULL CHECK(daily_limit BETWEEN 0 AND 20),monthly_limit INTEGER NOT NULL CHECK(monthly_limit BETWEEN 0 AND 600),spend_micros INTEGER NOT NULL DEFAULT 0 CHECK(spend_micros=0))'
 ])await db.prepare(sql).run();
}
async function stored(db,table,where,id){const exists=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?").bind(table).first();if(!exists)return {};const row=await db.prepare('SELECT data FROM '+table+' WHERE '+where+'=?').bind(id).first();return JSON.parse(row?.data||'{}')}
export async function communicationDirectory(env,owner){
 const workspace=await stored(env.DB,'novatek_workspace','id','user:'+owner),people=await stored(env.DB,'novatek_people_store','owner',owner),branches=await stored(env.DB,'novatek_branch_store','owner',owner);
 const prefs=(await env.DB.prepare('SELECT * FROM novatek_comm_preferences WHERE owner=?').bind(owner).all()).results||[];
 const directory=[...(workspace.contacts||[]).map(p=>({...p,kind:'contact'})),...(people.employees||[]).filter(p=>p.status!=='Inactive'&&(branches.branches||[]).some(b=>b.id===p.branchId&&!b.archived)).map(p=>({...p,kind:'employee'}))];
 return directory.map(p=>({id:p.id,kind:p.kind,name:p.name||'',email:p.email||'',phone:p.phone||'',type:p.type||'',status:p.status||'',department:p.department||'',branchId:p.branchId||'',tags:Array.isArray(p.tags)?p.tags:[],deletedAt:p.deletedAt,launchExcluded:p.launchExcluded,optOut:p.optOut,unsubscribed:p.unsubscribed,doNotContact:p.doNotContact,marketingOptOut:p.marketingOptOut,preferredChannel:p.preferredChannel||p.preferredContactMethod,channelPreferences:p.channelPreferences,preferences:Object.fromEntries(prefs.filter(r=>r.person===personKey(p)).map(r=>[r.channel,{allowed:!!r.allowed,marketing:!!r.marketing,source:r.source,updated:r.updated}]))}));
}
export async function commOptedOut(db,owner,channel,recipient){return !!await db.prepare('SELECT recipient FROM novatek_comm_optouts WHERE owner=? AND channel=? AND recipient=?').bind(owner,channel,recipient).first()}
export async function businessAllowance(env,owner,now=Date.now()){
 const day=new Date(now).toISOString().slice(0,10),month=day.slice(0,7),control=await env.DB.prepare('SELECT * FROM novatek_comm_controls WHERE owner=?').bind(owner).first(),dailyLimit=control?.daily_limit??20,monthlyLimit=control?.monthly_limit??600;
 const d=await env.DB.prepare('SELECT used,cost_micros FROM novatek_comm_business_budget WHERE owner=? AND period=?').bind(owner,day).first(),m=await env.DB.prepare('SELECT used,cost_micros FROM novatek_comm_business_budget WHERE owner=? AND period=?').bind(owner,month).first();
 return {day,month,dailyLimit,monthlyLimit,dailyUsed:d?.used||0,monthlyUsed:m?.used||0,remaining:Math.max(0,Math.min(dailyLimit-(d?.used||0),monthlyLimit-(m?.used||0))),spendLimitMicros:0,spentMicros:m?.cost_micros||0,currency:'USD'};
}
export function businessReservation(db,owner,allowance,count,cost,id){return [
 ...[allowance.day,allowance.month].map(period=>db.prepare('INSERT OR IGNORE INTO novatek_comm_business_budget(owner,period) VALUES (?,?)').bind(owner,period)),
 db.prepare('INSERT INTO novatek_comm_budget_guards(id,ok) SELECT ?,CASE WHEN (SELECT used FROM novatek_comm_business_budget WHERE owner=? AND period=?)+?<=? AND (SELECT used FROM novatek_comm_business_budget WHERE owner=? AND period=?)+?<=? AND (SELECT cost_micros FROM novatek_comm_business_budget WHERE owner=? AND period=?)+?<=? THEN 1 ELSE 0 END').bind(id,owner,allowance.day,count,allowance.dailyLimit,owner,allowance.month,count,allowance.monthlyLimit,owner,allowance.month,cost,allowance.spendLimitMicros),
 db.prepare('UPDATE novatek_comm_business_budget SET used=used+?,cost_micros=cost_micros+? WHERE owner=? AND period IN (?,?)').bind(count,cost,owner,allowance.day,allowance.month)
 ]}
export async function reserveDispatch(env,owner,id){
 const a=await businessAllowance(env,owner),rows=[[owner,a.day,a.dailyLimit],[owner,a.month,a.monthlyLimit],['*',a.day,20]],db=env.DB;
 try{await db.batch([
 ...rows.map(([who,period])=>db.prepare('INSERT OR IGNORE INTO novatek_comm_dispatch_budget(owner,period) VALUES (?,?)').bind(who,period)),
 ...rows.map(([who,period,limit])=>db.prepare('INSERT INTO novatek_comm_budget_guards(id,ok) SELECT ?,CASE WHEN used<? THEN 1 ELSE 0 END FROM novatek_comm_dispatch_budget WHERE owner=? AND period=?').bind('dispatch:'+id+':'+who+':'+period,limit,who,period)),
 ...rows.map(([who,period])=>db.prepare('UPDATE novatek_comm_dispatch_budget SET used=used+1 WHERE owner=? AND period=?').bind(who,period))]);return true}catch{return false}
}
export async function communicationAssets(env,owner,ids){
 if(!Array.isArray(ids)||ids.length>3||new Set(ids).size!==ids.length)fail('Choose up to three different attachments.');
 const rows=[];for(const id of ids){const row=await env.DB.prepare('SELECT id,name,mime,size,object_key FROM novatek_comm_assets WHERE owner=? AND id=?').bind(owner,id).first();if(!row)fail('An attachment is missing or belongs to another business.');rows.push(row)}return rows;
}
export async function attachmentPayload(env,owner,ids){
 const rows=await communicationAssets(env,owner,ids),attachments=[];if(rows.length&&!vaultReady(env))fail('Encrypted attachment storage is unavailable.',503);
 for(const row of rows){const object=await env.CASE_FILES.get(row.object_key);if(!object)fail('An attachment is unavailable.',503);const data=await unseal(env,await object.text(),owner+':communication:'+row.id);attachments.push({filename:row.name,content:data.data,content_type:row.mime})}return attachments;
}
export async function metadataFor(db,id){const row=await db.prepare('SELECT data FROM novatek_comm_delivery_meta WHERE delivery_id=?').bind(id).first();return row?JSON.parse(row.data):null}
export async function validCampaignRecipient(env,owner,item,meta){
 if(meta?.test)return item.recipient===meta.testRecipient;
 const channel=meta?.channel||'Email',purpose=meta?.purpose||'service',people=await communicationDirectory(env,owner),key=meta?.person||'contact:'+item.contact_id;
 const found=audienceReview(people,{channel,purpose,audience:'selected',selected:[key]}).recipients.some(p=>p.key===key&&p.recipient===item.recipient);
 return found&&!await commOptedOut(env.DB,owner,channel,item.recipient);
}
export async function communicationSettingsEndpoint(request,env,user){
 const db=env.DB,url=new URL(request.url);await communicationSchema(db);
 try{
  if(request.method==='GET'){
   if(url.pathname.endsWith('/history')){
    const search=String(url.searchParams.get('search')||'').slice(0,150),status=url.searchParams.get('status')||'',before=Number(url.searchParams.get('before')||Date.now()+1);
    const rows=await db.prepare("SELECT d.id,d.recipient,d.subject,d.status,d.error,d.created,d.due,m.data FROM novatek_delivery d LEFT JOIN novatek_comm_delivery_meta m ON m.delivery_id=d.id WHERE d.user_id=? AND d.created<? AND (?='' OR instr(lower(d.recipient||' '||d.subject),lower(?))>0) AND (?='' OR d.status=?) ORDER BY d.created DESC LIMIT 100").bind(user.id,Number.isFinite(before)?before:Date.now()+1,search,search,status,status).all();
    return commJson({messages:rows.results.map(r=>{const meta=JSON.parse(r.data||'{}');return {id:r.id,recipient:r.recipient,subject:r.subject,status:r.status,error:r.error,created:r.created,sendAt:r.due,channel:meta.channel||'Email',purpose:meta.purpose||'service',test:!!meta.test}})});
   }
   const people=await communicationDirectory(env,user.id);const optouts=(await db.prepare('SELECT channel,recipient,reason FROM novatek_comm_optouts WHERE owner=?').bind(user.id).all()).results;for(const p of people)for(const o of optouts)if((o.channel==='Email'?p.email.toLowerCase():phoneAddress(p.phone))===o.recipient)p.preferences[o.channel]={allowed:false,marketing:false,source:o.reason};const brand=await businessBranding(db,user.id,env),replyTo=await customerReplyAddress(db,user.id),groups=(await db.prepare('SELECT id,name,members FROM novatek_comm_groups WHERE owner=? ORDER BY name').bind(user.id).all()).results;
   const assets=(await db.prepare('SELECT id,name,mime,size FROM novatek_comm_assets WHERE owner=? ORDER BY created DESC').bind(user.id).all()).results;
   return commJson({people,groups:groups.map(g=>({...g,members:JSON.parse(g.members)})),assets,identity:{...brand,replyTo,from:env.EMAIL_FROM==='info@novatekbusinesssolutions.com'?env.EMAIL_FROM:'',verifiedAccountEmail:user.email},allowance:await businessAllowance(env,user.id),rates:Object.fromEntries(channels.map(ch=>[ch,channelRate(env,ch)||null])),senders:Object.fromEntries(channels.map(ch=>[ch,ch==='Email'?{approved:env.EMAIL_FROM==='info@novatekbusinesssolutions.com',address:env.EMAIL_FROM}:senderFor(env,user.id,ch)])),attachmentsReady:vaultReady(env)});
  }
  if(request.method!=='POST')return commJson({error:'Method not allowed.'},405);
  if(request.headers.get('Origin')!==url.origin||!request.headers.get('Content-Type')?.includes('application/json'))return commJson({error:'Invalid origin or format.'},403);
  const raw=await request.text();if(raw.length>1500000)fail('Attachment or request is too large.',413);const body=JSON.parse(raw),people=await communicationDirectory(env,user.id);
  if(body.action==='preferences'){
   if(!people.some(p=>personKey(p)===body.person)||!channels.includes(body.channel)||typeof body.allowed!=='boolean'||typeof body.marketing!=='boolean'||!String(body.source||'').trim()||String(body.source).length>300)fail('Select a person, channel and the source of their permission or preference.');
   await db.prepare('INSERT INTO novatek_comm_preferences(owner,person,channel,allowed,marketing,source,updated) VALUES (?,?,?,?,?,?,?) ON CONFLICT(owner,person,channel) DO UPDATE SET allowed=excluded.allowed,marketing=excluded.marketing,source=excluded.source,updated=excluded.updated').bind(user.id,body.person,body.channel,+body.allowed,+(body.allowed&&body.marketing),String(body.source).trim(),Date.now()).run();
   return commJson({saved:true});
  }
  if(body.action==='group'){
   if(!/^[a-f0-9-]{36}$/i.test(body.id||'')||!String(body.name||'').trim()||body.name.length>80||!Array.isArray(body.members)||!body.members.length||body.members.length>1000||body.members.some(key=>!people.some(p=>personKey(p)===key)))fail('Name the group and choose people from this business.');
   const count=await db.prepare('SELECT count(*) AS n FROM novatek_comm_groups WHERE owner=?').bind(user.id).first();if(count.n>=30&&!await db.prepare('SELECT id FROM novatek_comm_groups WHERE owner=? AND id=?').bind(user.id,body.id).first())fail('The 30-group limit has been reached.',429);
   await db.prepare('INSERT INTO novatek_comm_groups(owner,id,name,members) VALUES (?,?,?,?) ON CONFLICT(owner,id) DO UPDATE SET name=excluded.name,members=excluded.members').bind(user.id,body.id,body.name.trim(),JSON.stringify([...new Set(body.members)])).run();return commJson({saved:true});
  }
  if(body.action==='limits'){
   if(!Number.isInteger(body.daily)||body.daily<0||body.daily>20||!Number.isInteger(body.monthly)||body.monthly<0||body.monthly>600)fail('Choose a daily limit up to 20 and a monthly limit up to 600.');
   await db.prepare('INSERT INTO novatek_comm_controls(owner,daily_limit,monthly_limit) VALUES (?,?,?) ON CONFLICT(owner) DO UPDATE SET daily_limit=excluded.daily_limit,monthly_limit=excluded.monthly_limit').bind(user.id,body.daily,body.monthly).run();return commJson({saved:true});
  }
  if(body.action==='attachment'){
   if(!vaultReady(env))fail('Encrypted attachments are not connected.',503);
   const allowed={'application/pdf':['pdf','JVBERi'],'image/png':['png','iVBORw0KGgo'],'image/jpeg':['jpg','/9j/']},rule=allowed[body.mime];
   if(!rule||typeof body.data!=='string'||body.data.length>1400000||!body.data.startsWith(rule[1])||!/^[A-Za-z0-9+/]+={0,2}$/.test(body.data)||!String(body.name||'').trim()||body.name.length>120||/[\x00-\x1f\\/]/.test(body.name)||!new RegExp('\\.'+(rule[0]==='jpg'?'jpe?g':rule[0])+'$','i').test(body.name))fail('Choose a PDF, PNG or JPEG up to 1 MB with a matching filename.');
   const bytes=from64(body.data);if(bytes.length>1048576)fail('Maximum attachment size is 1 MB.',413);await screenUpload(env,bytes,body.mime);
   const id=crypto.randomUUID(),key='communication-files/'+user.id+'/'+id;
   const r=await db.prepare('INSERT INTO novatek_comm_assets(id,owner,name,mime,size,object_key,created) SELECT ?,?,?,?,?,?,? WHERE (SELECT COALESCE(SUM(size),0) FROM novatek_comm_assets WHERE owner=?)+?<=10485760').bind(id,user.id,body.name,body.mime,bytes.length,key,Date.now(),user.id,bytes.length).run();if(!r.meta.changes)fail('This business has reached its 10 MB attachment allowance.',429);
   try{await env.CASE_FILES.put(key,await seal(env,{data:body.data},user.id+':communication:'+id),{httpMetadata:{contentType:'application/octet-stream'}})}catch(e){await db.prepare('DELETE FROM novatek_comm_assets WHERE id=? AND owner=?').bind(id,user.id).run();throw e}return commJson({id,name:body.name,mime:body.mime,size:bytes.length});
  }
  if(['rename-attachment','delete-attachment'].includes(body.action)){
   const row=await db.prepare('SELECT * FROM novatek_comm_assets WHERE id=? AND owner=?').bind(body.id,user.id).first();if(!row)fail('Attachment not found.',404);
   const pending=await db.prepare("SELECT m.data FROM novatek_comm_delivery_meta m JOIN novatek_delivery d ON d.id=m.delivery_id WHERE d.user_id=? AND d.status IN ('queued','sending')").bind(user.id).all();if(pending.results.some(r=>JSON.parse(r.data).attachments?.includes(body.id)))fail('Cancel queued messages using this attachment before changing it.',409);
   if(body.action==='rename-attachment'){const extension=row.name.split('.').pop();if(!String(body.name||'').trim()||body.name.length>120||/[\x00-\x1f\\/]/.test(body.name)||body.name.split('.').pop().toLowerCase()!==extension.toLowerCase())fail('Keep the file extension when renaming.');await db.prepare('UPDATE novatek_comm_assets SET name=? WHERE owner=? AND id=?').bind(body.name,user.id,body.id).run()}
   else{await env.CASE_FILES.delete(row.object_key);await db.prepare('DELETE FROM novatek_comm_assets WHERE owner=? AND id=?').bind(user.id,body.id).run()}return commJson({saved:true});
  }
  fail('Unknown communication setting.');
 }catch(e){return commJson({error:e.status?e.message:'Communication settings could not be saved. Refresh and try again.'},e.status||503)}
}
export async function publicUnsubscribe(request,env){
 const url=new URL(request.url),token=url.searchParams.get('token')||'';if(!/^[a-f0-9]{64}$/.test(token))return new Response('This unsubscribe link is invalid.',{status:400});
 await communicationSchema(env.DB);const row=await env.DB.prepare('SELECT owner,recipient FROM novatek_comm_unsubscribe WHERE token_hash=?').bind(await commHash(token)).first();if(!row)return new Response('This unsubscribe link is invalid.',{status:404});
 if(request.method==='POST'){
  await env.DB.prepare('INSERT INTO novatek_comm_optouts(owner,channel,recipient,reason,updated) VALUES (?,?,?,?,?) ON CONFLICT(owner,channel,recipient) DO UPDATE SET reason=excluded.reason,updated=excluded.updated').bind(row.owner,'Email',row.recipient,'Recipient unsubscribe',Date.now()).run();
  return new Response('You have been unsubscribed from this business’s group emails.',{headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}});
 }
 if(request.method!=='GET')return new Response('Method not allowed',{status:405});
 return new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Unsubscribe</title><body><main><h1>Email preferences</h1><p>Stop group emails from the business that sent you this link. No sign-in is needed.</p><form method="post"><button type="submit">Unsubscribe / Se désabonner / Dezabòne / Cancelar suscripción</button></form></main></body></html>',{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; form-action 'self'; frame-ancestors 'none'"}});
}
