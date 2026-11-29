import {communicationSettingsEndpoint,publicUnsubscribe,metadataFor,validCampaignRecipient,attachmentPayload,channelRate,senderFor,reserveDispatch} from './communication-service.js';
import {estimateCampaign} from '../dist/campaign-model.js';
import {mobileWebhook,sendMobile} from './communication-mobile.js';
import {bulkSchema,bulkEmailEndpoint,bulkReadiness,emailAllowance,campaignContactEligible} from './bulk-email.js';
import {customerReplyAddress,replyAddressError} from './customer-reply-address.js';
import {businessBranding,brandedEmail} from './business-branding.js';
import {subscriberEmailEnabled} from './subscriber-email.js';
import {liveBillingEmailReady,isLiveBillingDelivery} from './billing-email-policy.js';
import {meteredAllowed,meteredDenied} from './service-access.js';
import {authenticatedUser,accountEntitlement} from './auth.js';
import {startTrial,reserveTrial} from './trial-policy.js';
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
export const ownerEmailEnabled=(env,id)=>env.OWNER_EMAIL_ENABLED==='true'&&!!env.NOVATEK_OWNER_USER_ID&&id===env.NOVATEK_OWNER_USER_ID;
const list=value=>String(value||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
const hash=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))).map(x=>x.toString(16).padStart(2,'0')).join('');
export async function deliverySchema(db){
 await bulkSchema(db);
 await db.prepare('CREATE TABLE IF NOT EXISTS novatek_subscriber_package_email_links(delivery_id TEXT PRIMARY KEY,package_id TEXT NOT NULL,kind TEXT NOT NULL,UNIQUE(package_id,kind))').run();
 await db.prepare("CREATE TABLE IF NOT EXISTS novatek_delivery (id TEXT PRIMARY KEY,user_id TEXT NOT NULL,fingerprint TEXT NOT NULL,recipient TEXT NOT NULL,subject TEXT NOT NULL,body TEXT NOT NULL,status TEXT NOT NULL,due INTEGER NOT NULL,created INTEGER NOT NULL,provider_id TEXT UNIQUE,attempts INTEGER DEFAULT 0,last_attempt INTEGER DEFAULT 0,error TEXT)").run();
 await db.prepare('CREATE TABLE IF NOT EXISTS novatek_owner_email_links(delivery_id TEXT PRIMARY KEY,created INTEGER NOT NULL)').run();
 await db.prepare('CREATE TABLE IF NOT EXISTS novatek_subscriber_email_links(delivery_id TEXT PRIMARY KEY,user_id TEXT NOT NULL,created INTEGER NOT NULL)').run();
 await db.prepare('CREATE INDEX IF NOT EXISTS novatek_delivery_due ON novatek_delivery(status,due)').run();
 await db.prepare('CREATE TABLE IF NOT EXISTS novatek_delivery_budget (day TEXT PRIMARY KEY,used INTEGER DEFAULT 0)').run();
 await db.prepare('CREATE TABLE IF NOT EXISTS novatek_email_suppression (recipient TEXT PRIMARY KEY,reason TEXT NOT NULL)').run();
 await db.prepare('CREATE TABLE IF NOT EXISTS novatek_email_events (id TEXT PRIMARY KEY,received INTEGER NOT NULL)').run();
}
export function validateDelivery(body,now=Date.now()){
 if(!body||!/^[-a-zA-Z0-9]{16,64}$/.test(body.requestId||'')||body.channel!=='Email'||body.consent!==true)throw Error('Choose email and confirm permission to send this service message.');
 const recipient=String(body.recipient||'').trim().toLowerCase(),subject=String(body.subject||'').trim(),text=String(body.body||'').trim(),due=body.sendAt?Date.parse(body.sendAt):now;
 if(!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(recipient)||recipient.length>254||!subject||subject.length>200||/[\r\n]/.test(subject)||!text||text.length>10000||!Number.isFinite(due)||due<now-60000||due>now+7*86400000)throw Error('Check the recipient, subject, message and send time.');
 return {recipient,subject,body:text,due:Math.max(now,due),sendAt:body.sendAt||null};
}
export function configured(env){return env.EMAIL_DELIVERY_ENABLED==='true'&&(typeof env.SEND_EMAIL==='function'||!!env.RESEND_API_KEY)&&env.EMAIL_FROM==='info@novatekbusinesssolutions.com'&&(list(env.EMAIL_TEST_RECIPIENTS).length>0||env.OWNER_EMAIL_ENABLED==='true'||env.SUBSCRIBER_EMAIL_ENABLED==='true')}
const publicMessage=r=>({id:r.id,status:r.status,sendAt:new Date(r.due).toISOString(),error:r.error||null});
export async function processOutbox(env,onlyId){
 if(!env.DB||(!((env.METERED_OWNER_TEST_ENABLED==='true'||env.SUBSCRIBER_EMAIL_ENABLED==='true')&&configured(env))&&!liveBillingEmailReady(env)))return;
 await deliverySchema(env.DB);const now=Date.now();
 const row=await env.DB.prepare("SELECT * FROM novatek_delivery WHERE status='queued' AND due<=?"+(onlyId?' AND id=?':'')+' ORDER BY due LIMIT 1').bind(...(onlyId?[now,onlyId]:[now])).first();if(!row)return;const liveBilling=await isLiveBillingDelivery(env,row);const ownerProduction=ownerEmailEnabled(env,row.user_id)&&!!await env.DB.prepare('SELECT delivery_id FROM novatek_owner_email_links WHERE delivery_id=?').bind(row.id).first();const subscriberProduction=!!await env.DB.prepare('SELECT delivery_id FROM novatek_subscriber_email_links WHERE delivery_id=? AND user_id=?').bind(row.id,row.user_id).first()&&await subscriberEmailEnabled(env,row.user_id);if(!liveBilling&&!subscriberProduction&&!meteredAllowed(env,row.user_id)){await env.DB.prepare("UPDATE novatek_delivery SET status='blocked',error=? WHERE id=? AND status='queued'").bind('Paid service activation is required. Preview accounts cannot send.',row.id).run();return;}
 const campaignItem=await env.DB.prepare('SELECT contact_id FROM novatek_email_campaign_items WHERE delivery_id=?').bind(row.id).first();
 const meta=await metadataFor(env.DB,row.id),rate=meta&&estimateCampaign([row],meta.channel,channelRate(env,meta.channel));
 if(campaignItem&&(env.BULK_EMAIL_ENABLED!=='true'||!await validCampaignRecipient(env,row.user_id,{...row,...campaignItem},meta)||meta&&(!rate.verified||rate.estimatedMicros>0||meta.channel!=='Email'&&!senderFor(env,row.user_id,meta.channel)?.approved))){
  await env.DB.prepare("UPDATE novatek_delivery SET status='blocked',error=? WHERE id=? AND status='queued'").bind('Group sending is disabled or the contact changed / opted out after review.',row.id).run();return;
 }
 const claim=await env.DB.prepare("UPDATE novatek_delivery SET status='sending',attempts=attempts+1,last_attempt=? WHERE id=? AND status='queued'").bind(now,row.id).run();if(!claim.meta.changes)return;
 if(campaignItem&&!await reserveDispatch(env,row.user_id,row.id)){await env.DB.prepare("UPDATE novatek_delivery SET status='blocked',error=? WHERE id=?").bind('The business or platform sending-day allowance has been reached. No send was attempted.',row.id).run();return}
 const suppressed=await env.DB.prepare('SELECT recipient FROM novatek_email_suppression WHERE recipient=?').bind(row.recipient).first();
 if(suppressed||(!liveBilling&&!ownerProduction&&!subscriberProduction&&!list(env.EMAIL_TEST_RECIPIENTS).includes(row.recipient))){
  await env.DB.prepare("UPDATE novatek_delivery SET status='blocked',error=? WHERE id=?").bind('Recipient is suppressed or outside the testing allowlist.',row.id).run();return;
 }
 try{
  if(meta&&meta.channel!=='Email'){await sendMobile(env,row,meta);return}
  const subscriberAgreement=row.user_id===env.NOVATEK_OWNER_USER_ID&&!!await env.DB.prepare('SELECT delivery_id FROM novatek_subscriber_package_email_links WHERE delivery_id=?').bind(row.id).first();
  const sandboxBilling=env.STRIPE_MODE==='sandbox'&&row.user_id===env.NOVATEK_OWNER_USER_ID&&!!await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='novatek_billing_email_links'").first()&&!!await env.DB.prepare('SELECT delivery_id FROM novatek_billing_email_links WHERE delivery_id=? AND recipient=?').bind(row.id,row.recipient).first();
  const platformMail=liveBilling||sandboxBilling||subscriberAgreement;
  const replyTo=platformMail?env.EMAIL_FROM:await customerReplyAddress(env.DB,row.user_id);
  if(!replyTo){
   await env.DB.prepare("UPDATE novatek_delivery SET status='blocked',error=? WHERE id=?").bind(replyAddressError,row.id).run();return;
  }
  const brand=platformMail?{}:await businessBranding(env.DB,row.user_id,env);
  if(meta?.purpose==='marketing'&&!brand.address)throw Error('Mailing address is required');
  const text=row.body+([brand.email,brand.phone,brand.website].filter(Boolean).length?'\n\n'+[brand.name,brand.email,brand.phone,brand.website].filter(Boolean).join(' · '):'')+(meta?'\n\n'+(brand.name||'')+(brand.address?'\n'+brand.address:'')+'\nUnsubscribe / Se désabonner / Dezabòne / Cancelar suscripción: '+meta.unsubscribeUrl:''),branding=brandedEmail(brand,text);
  if(meta){const files=await attachmentPayload(env,row.user_id,meta.attachments||[]);branding.attachments=[...(branding.attachments||[]),...files];branding.headers={'List-Unsubscribe':'<'+meta.unsubscribeUrl+'>','List-Unsubscribe-Post':'List-Unsubscribe=One-Click'}}
  const businessSender=String(brand.name||'Your business').replace(/[\r\n<>"\\]/g,' ').slice(0,120)+' via NovaTek';
  const from=(subscriberAgreement?'Johnny Jean-Baptiste | NovaTek':platformMail?'NovaTek Business Solutions':businessSender)+' <'+env.EMAIL_FROM+'>';
  if(typeof env.SEND_EMAIL==='function'){
   const result=await env.SEND_EMAIL({id:row.id,recipient:row.recipient,subject:(liveBilling||ownerProduction||subscriberProduction?'':'[NovaTek TEST] ')+row.subject,body:text,from,replyTo,...branding});
   if(!result?.id)throw Error('Missing acceptance');
   await env.DB.prepare("UPDATE novatek_delivery SET status='accepted',provider_id=?,error=NULL WHERE id=?").bind(result.id,row.id).run();return;
  }
  const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'novatek-'+row.id},body:JSON.stringify({from,to:[row.recipient],reply_to:replyTo,subject:(liveBilling||ownerProduction||subscriberProduction?'':'[NovaTek TEST] ')+row.subject,text,...branding}),signal:AbortSignal.timeout(15000)});
  const data=await response.json();
  if(!response.ok||!data.id){await env.DB.prepare("UPDATE novatek_delivery SET status='failed',error=? WHERE id=?").bind('Email service rejected the request. Review before creating a new send.',row.id).run();return}
  await env.DB.prepare("UPDATE novatek_delivery SET status='accepted',provider_id=?,error=NULL WHERE id=?").bind(data.id,row.id).run();
 }catch{
  // A timeout may follow provider acceptance. Do not resend with a new key.
  await env.DB.prepare("UPDATE novatek_delivery SET status='uncertain',error=? WHERE id=?").bind('Delivery could not be confirmed. Check provider history before trying again.',row.id).run();
 }
}
export async function verifyEmailWebhook(raw,headers,secret,now=Date.now()){
 const id=headers.get('svix-id'),timestamp=headers.get('svix-timestamp'),signature=headers.get('svix-signature');
 if(!id||!/^\d+$/.test(timestamp||'')||Math.abs(now/1000-Number(timestamp))>300||!secret?.startsWith('whsec_'))throw Error('Unverified event');
 const bytes=Uint8Array.from(atob(secret.slice(6)),c=>c.charCodeAt(0)),key=await crypto.subtle.importKey('raw',bytes,{name:'HMAC',hash:'SHA-256'},false,['verify']);
 let valid=false;for(const part of (signature||'').split(' ')){const [version,value]=part.split(',');if(version!=='v1'||!value)continue;try{if(await crypto.subtle.verify('HMAC',key,Uint8Array.from(atob(value),c=>c.charCodeAt(0)),new TextEncoder().encode(id+'.'+timestamp+'.'+raw)))valid=true}catch{}}
 if(!valid)throw Error('Unverified event');return {id,event:JSON.parse(raw)};
}
export async function deliveryEndpoint(request,env){
 if(!env.DB)return json({error:'Message storage unavailable.'},503);const url=new URL(request.url);await deliverySchema(env.DB);
 if(url.pathname==='/api/messages/unsubscribe')return publicUnsubscribe(request,env);
 if(['/api/messages/mobile/inbound','/api/messages/mobile/status'].includes(url.pathname))return mobileWebhook(request,env);
 if(url.pathname==='/api/messages/webhook'){
  if(request.method!=='POST'||!env.RESEND_WEBHOOK_SECRET)return json({error:'Delivery events are not configured.'},503);
  const raw=await request.text();if(raw.length>128000)return json({error:'Event too large.'},413);let result;
  try{result=await verifyEmailWebhook(raw,request.headers,env.RESEND_WEBHOOK_SECRET)}catch{return json({error:'Unverified event.'},400)}
  if(await env.DB.prepare('SELECT id FROM novatek_email_events WHERE id=?').bind(result.id).first())return json({received:true});
  const e=result.event,r=await env.DB.prepare('SELECT id,recipient,status FROM novatek_delivery WHERE provider_id=?').bind(e.data?.email_id||'').first();
  if(r){const status=({'email.delivered':'delivered','email.bounced':'bounced','email.complained':'complained','email.failed':'failed'})[e.type];if(status){if(['bounced','complained'].includes(status))await env.DB.prepare('INSERT OR IGNORE INTO novatek_email_suppression (recipient,reason) VALUES (?,?)').bind(r.recipient,status).run();await env.DB.prepare("UPDATE novatek_delivery SET status=? WHERE id=? AND status NOT IN ('bounced','complained')").bind(status,r.id).run()}}
  await env.DB.prepare('INSERT OR IGNORE INTO novatek_email_events (id,received) VALUES (?,?)').bind(result.id,Date.now()).run();return json({received:true});
 }
 const user=env.AUTH_MODE==='supabase'?await authenticatedUser(request,env):null;if(!user)return json({error:'Sign in and verify your email to send through NovaTek.'},401);
 if(['/api/messages/communications/settings','/api/messages/communications/history'].includes(url.pathname))return communicationSettingsEndpoint(request,env,user);
 const subscriberProduction=await subscriberEmailEnabled(env,user.id);
 if(url.pathname.startsWith('/api/messages/campaigns/'))return bulkEmailEndpoint(request,env,user,subscriberProduction);
 if(url.pathname==='/api/messages/config'&&request.method==='GET')return json({email:(meteredAllowed(env,user.id)||subscriberProduction)&&configured(env),access:subscriberProduction?'subscriber-email':ownerEmailEnabled(env,user.id)?'owner-email-only':'activation-required',sms:false,whatsapp:false,mode:subscriberProduction?'subscriber-production':ownerEmailEnabled(env,user.id)?'owner-production':'private-test',...(await emailAllowance(env.DB)),bulk:await bulkReadiness(env,user,subscriberProduction),marketing:false,scheduled:(meteredAllowed(env,user.id)||subscriberProduction)&&configured(env)&&env.OUTBOX_SCHEDULER_ENABLED==='true'});
 if(url.pathname==='/api/messages/status'&&request.method==='GET'){
  const row=await env.DB.prepare('SELECT * FROM novatek_delivery WHERE id=? AND user_id=?').bind(url.searchParams.get('id')||'',user.id).first();return row?json(publicMessage(row)):json({error:'Message not found.'},404);
 }
 if(!['/api/messages/send','/api/messages/cancel'].includes(url.pathname)||request.method!=='POST')return json({error:'Not found.'},404);
 if(request.headers.get('Origin')!==url.origin)return json({error:'Invalid origin.'},403);
 if(!request.headers.get('Content-Type')?.includes('application/json'))return json({error:'Expected JSON.'},415);
 const raw=await request.text();if(raw.length>20000)return json({error:'Message too large.'},413);let body;try{body=JSON.parse(raw)}catch{return json({error:'Invalid message.'},400)}
 if(url.pathname.endsWith('/cancel')){const r=await env.DB.prepare("UPDATE novatek_delivery SET status='canceled' WHERE id=? AND user_id=? AND status='queued'").bind(body.id||'',user.id).run();return r.meta.changes?json({status:'canceled'}):json({error:'Only queued messages can be canceled.'},409)}
 if(!meteredAllowed(env,user.id)&&!subscriberProduction)return meteredDenied();if(!configured(env))return json({error:'Automated email is awaiting its secure sending connection.'},503);
 if(!subscriberProduction&&!accountEntitlement(user,env).unlimited&&!list(env.MESSAGE_TEST_USER_IDS).includes(user.id.toLowerCase()))return json({error:'Automated delivery is invitation-only during testing.'},403);
 if(body.purpose==='marketing')return json({error:'Marketing delivery is not enabled. Use the approved campaign provider with unsubscribe handling.'},403);
 let m;try{m=validateDelivery(body)}catch(e){return json({error:e.message},400)}
 if(m.sendAt&&env.OUTBOX_SCHEDULER_ENABLED!=='true')return json({error:'Scheduled sending is not connected yet.'},503);
 if(!subscriberProduction&&!ownerEmailEnabled(env,user.id)&&!list(env.EMAIL_TEST_RECIPIENTS).includes(m.recipient))return json({error:'Use an approved test inbox. Customer delivery is not enabled.'},403);
 const id=await hash(user.id+':'+body.requestId),fingerprint=await hash(JSON.stringify([m.recipient,m.subject,m.body,m.sendAt]));
 const previous=await env.DB.prepare('SELECT * FROM novatek_delivery WHERE id=?').bind(id).first();if(previous)return previous.fingerprint===fingerprint?json(publicMessage(previous)):json({error:'This send ID already belongs to a different message.'},409);
 if(!await customerReplyAddress(env.DB,user.id))return json({error:replyAddressError,code:'business_reply_email_required'},422);
 if(!subscriberProduction&&!accountEntitlement(user,env).unlimited){try{await startTrial(env.DB,'user:'+user.id);await reserveTrial(env.DB,'user:'+user.id,{feature:'emailSend',requestId:body.requestId,maxCostCents:1})}catch(e){if(e.status===429)return json({error:e.message,code:'usage_limit_reached',feature:'emailSend'},429);if(e.status===403)return json({error:'Your free trial has ended.',code:'trial_expired'},403);return json({error:'Unable to check your allowance. Please try again.',code:'allowance_check_failed'},e.status||503)}}
 const day=new Date().toISOString().slice(0,10);await env.DB.prepare('INSERT OR IGNORE INTO novatek_delivery_budget (day) VALUES (?)').bind(day).run();
 const budget=await env.DB.prepare('UPDATE novatek_delivery_budget SET used=used+1 WHERE day=? AND used<20').bind(day).run();if(!budget.meta.changes)return json({error:'The daily email safety limit has been reached. No additional send was created.',code:'service_limit_reached'},429);
 const insert=env.DB.prepare('INSERT OR IGNORE INTO novatek_delivery (id,user_id,fingerprint,recipient,subject,body,status,due,created) VALUES (?,?,?,?,?,?,?,?,?)').bind(id,user.id,fingerprint,m.recipient,m.subject,m.body,'queued',m.due,Date.now());
 if(ownerEmailEnabled(env,user.id)){if(typeof env.DB.batch!=='function')return json({error:'Atomic email storage is unavailable.'},503);await env.DB.batch([insert,env.DB.prepare('INSERT OR IGNORE INTO novatek_owner_email_links(delivery_id,created) VALUES (?,?)').bind(id,Date.now())]);}else if(subscriberProduction){if(typeof env.DB.batch!=='function')return json({error:'Atomic email storage is unavailable.'},503);await env.DB.batch([insert,env.DB.prepare('INSERT OR IGNORE INTO novatek_subscriber_email_links(delivery_id,user_id,created) VALUES (?,?,?)').bind(id,user.id,Date.now())]);}else await insert.run();
 await processOutbox(env,id);const saved=await env.DB.prepare('SELECT * FROM novatek_delivery WHERE id=?').bind(id).first();return saved.fingerprint===fingerprint?json(publicMessage(saved)):json({error:'Conflicting send request.'},409);
}
