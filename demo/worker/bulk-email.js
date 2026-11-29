import {communicationSchema,communicationDirectory,commOptedOut,businessAllowance,businessReservation,channelRate,senderFor,communicationAssets,commHash,publicCommOrigin} from './communication-service.js';
import {audienceReview,estimateCampaign,channels} from '../dist/campaign-model.js';
import {reviewEmailAudience} from '../dist/email-audience.js';
import {businessBranding} from './business-branding.js';
import {customerReplyAddress,replyAddressError} from './customer-reply-address.js';
import {validateDelivery,configured,ownerEmailEnabled} from './message-delivery.js';
import {meteredAllowed} from './service-access.js';
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
const digest=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))).map(x=>x.toString(16).padStart(2,'0')).join('');
export async function bulkSchema(db){
 await communicationSchema(db);
 await db.prepare('CREATE TABLE IF NOT EXISTS novatek_email_campaigns(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,fingerprint TEXT NOT NULL,created INTEGER NOT NULL,count INTEGER NOT NULL CHECK(count BETWEEN 1 AND 20))').run();
 await db.prepare('CREATE TABLE IF NOT EXISTS novatek_email_campaign_items(delivery_id TEXT PRIMARY KEY,campaign_id TEXT NOT NULL,contact_id TEXT NOT NULL,request_id TEXT NOT NULL)').run();
 await db.prepare('CREATE INDEX IF NOT EXISTS novatek_email_campaign_owner ON novatek_email_campaigns(user_id,created)').run();
}
export async function emailAllowance(db){
 const day=new Date().toISOString().slice(0,10),row=await db.prepare('SELECT used FROM novatek_delivery_budget WHERE day=?').bind(day).first();
 return {day,dailySendingLimit:20,used:Number(row?.used||0),remaining:Math.max(0,20-Number(row?.used||0)),scope:'platform-shared',resetsAt:new Date(Date.parse(day)+86400000).toISOString()};
}
export async function bulkReadiness(env,user,subscriber,channel='Email'){
 if(env.BULK_EMAIL_ENABLED!=='true')return {enabled:false,reason:'Bulk email is awaiting provider allowance verification and activation. No upgrade is automatic.'};
 if(channel!=='Email'&&(!senderFor(env,user.id,channel)?.approved||!env.TWILIO_AUTH_TOKEN||!env.TWILIO_ACCOUNT_SID))return {enabled:false,reason:'This channel needs an approved business sender and provider connection.'};
 if(!configured(env)||!(subscriber||(ownerEmailEnabled(env,user.id)&&meteredAllowed(env,user.id))))return {enabled:false,reason:'This account is not enabled for group email delivery.'};
 if(env.OUTBOX_SCHEDULER_ENABLED!=='true'||env.BACKGROUND_JOBS_ENABLED!=='true')return {enabled:false,reason:'The background email queue is not enabled.'};
 const table=await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='novatek_job_runs'").first();
 const last=table&&await env.DB.prepare("SELECT status,finished FROM novatek_job_runs WHERE kind='timer' ORDER BY started DESC LIMIT 1").first();
 if(!last||last.status!=='Completed'||last.finished<Date.now()-15*60000)return {enabled:false,reason:'The background email queue needs a successful health check.'};
 return {enabled:true,reason:''};
}
async function contactsFor(db,user){
 const table=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='novatek_workspace'").first();
 const row=table&&await db.prepare('SELECT data FROM novatek_workspace WHERE id=?').bind('user:'+user).first();
 return JSON.parse(row?.data||'{}').contacts||[];
}
export async function campaignContactEligible(db,user,contactId,recipient){
 return reviewEmailAudience(await contactsFor(db,user)).recipients.some(c=>String(c.contact)===String(contactId)&&c.recipient===recipient);
}
async function campaignStatus(db,id,user){
 const campaign=await db.prepare('SELECT id,created,count FROM novatek_email_campaigns WHERE id=? AND user_id=?').bind(id,user).first();
 if(!campaign)return null;
 const rows=await db.prepare('SELECT d.id,d.status,d.error,d.recipient,i.request_id FROM novatek_delivery d JOIN novatek_email_campaign_items i ON i.delivery_id=d.id WHERE i.campaign_id=? AND d.user_id=? ORDER BY d.recipient').bind(id,user).all();
 return {...campaign,messages:rows.results.map(r=>({id:r.id,requestId:r.request_id,recipient:r.recipient,status:r.status,error:r.error||null}))};
}
export async function bulkEmailEndpoint(request,env,user,subscriber){
 const db=env.DB,url=new URL(request.url);await bulkSchema(db);
 if(url.pathname==='/api/messages/campaigns/status'&&request.method==='GET'){
  const result=await campaignStatus(db,url.searchParams.get('id')||'',user.id);return result?json(result):json({error:'Campaign not found.'},404);
 }
 if(request.method!=='POST'||!['review','enqueue','cancel','test'].some(p=>url.pathname==='/api/messages/campaigns/'+p))return json({error:'Not found.'},404);
 if(request.headers.get('Origin')!==url.origin)return json({error:'Invalid origin.'},403);
 if(!request.headers.get('Content-Type')?.includes('application/json'))return json({error:'Expected JSON.'},415);
 const raw=await request.text();if(raw.length>250000)return json({error:'Group message is too large.'},413);
 let body;try{body=JSON.parse(raw)}catch{return json({error:'Invalid group message.'},400)}
 if(url.pathname.endsWith('/cancel')){
  const saved=await campaignStatus(db,body.id,user.id);if(!saved)return json({error:'Campaign not found.'},404);
  await db.prepare("UPDATE novatek_delivery SET status='canceled' WHERE user_id=? AND status='queued' AND id IN (SELECT delivery_id FROM novatek_email_campaign_items WHERE campaign_id=?)").bind(user.id,body.id).run();
  return json(await campaignStatus(db,body.id,user.id));
 }
 if(!body||!/^[-a-zA-Z0-9]{16,64}$/.test(body.requestId||'')||!['service','marketing'].includes(body.purpose)||body.consent!==true)return json({error:'Choose a message purpose and confirm recipient permission.'},400);
 if(!Array.isArray(body.items)||body.items.length<1||body.items.length>20)return json({error:'Select between 1 and 20 recipients. The existing shared daily limit still applies.'},400);
 const channel=body.channel||'Email',testing=url.pathname.endsWith('/test'),attachments=body.attachments||[];
 if(!channels.includes(channel))return json({error:'Choose a supported channel.'},400);
 if(testing&&(channel!=='Email'||body.items.length!==1||!user.email))return json({error:'Test email sends one preview to your verified sign-in email only.'},400);
 if(channel!=='Email'&&attachments.length)return json({error:'Attachments are currently supported for email only.'},400);
 let assets;try{assets=await communicationAssets(env,user.id,attachments)}catch(e){return json({error:e.message},400)}
 let items;try{items=body.items.map(item=>{
  const validated=validateDelivery({...item,recipient:channel==='Email'?item.recipient:'phone@example.test',channel:'Email',consent:true,sendAt:body.sendAt});
  if(channel!=='Email'&&!/^\+[1-9]\d{7,14}$/.test(item.recipient||''))throw Error('Use a phone number with country code.');
  return {...validated,recipient:testing?user.email.toLowerCase():channel==='Email'?validated.recipient:item.recipient,requestId:item.requestId,contactId:String(item.contactId||''),person:item.person||'contact:'+item.contactId,subject:testing?'[TEST] '+validated.subject:validated.subject};
 });if(items.some(i=>!i.contactId)||new Set(items.map(i=>i.recipient)).size!==items.length||new Set(items.map(i=>i.requestId)).size!==items.length)throw Error('Select unique contacts and addresses.')}catch(e){return json({error:e.message},400)}
 const id=await digest('campaign:'+user.id+':'+body.requestId),fingerprint=await digest(JSON.stringify([channel,body.purpose,body.sendAt||null,attachments,body.whatsappTemplate||null,items.map(i=>[i.requestId,i.person,i.recipient,i.subject,i.body])]));
 const previous=await db.prepare('SELECT fingerprint FROM novatek_email_campaigns WHERE id=? AND user_id=?').bind(id,user.id).first();
 if(previous)return previous.fingerprint===fingerprint?json({...await campaignStatus(db,id,user.id),alreadyQueued:true}):json({error:'This campaign was already queued with different contents. Refresh its delivery status.'},409);
 const people=await communicationDirectory(env,user.id),audience=audienceReview(people,{channel,purpose:body.purpose,audience:'selected',selected:items.map(i=>i.person)}),excluded=[];
 for(const item of items){
  const contact=audience.recipients.find(c=>c.key===item.person&&(testing||c.recipient===item.recipient));
  const suppression=channel==='Email'&&await db.prepare('SELECT reason FROM novatek_email_suppression WHERE recipient=?').bind(item.recipient).first();
  if(!contact||suppression||!testing&&await commOptedOut(db,user.id,channel,item.recipient))excluded.push({recipient:item.recipient,reason:suppression?'Delivery suppressed':audience.excluded.find(c=>c.key===item.person)?.reason||'Contact changed, opted out or is not synchronized'});
 }
 const allowance=await emailAllowance(db),business=await businessAllowance(env,user.id),readiness=await bulkReadiness(env,user,subscriber,channel),replyTo=await customerReplyAddress(db,user.id),price=estimateCampaign(items,channel,channelRate(env,channel));
 let reason=readiness.reason||(!replyTo?replyAddressError:excluded.length?'Review excluded recipients before queuing.':items.length>Math.min(allowance.remaining,business.remaining)?'This group exceeds the remaining business or platform allowance.':!price.verified?'Prices are not verified. Save drafts; sending remains disabled.':price.estimatedMicros>0?'This business has a zero-spend limit. Paid sending is disabled.':'');
 const brand=await businessBranding(db,user.id,env);
 if(body.purpose==='marketing'&&!brand.address)reason='Add the business mailing address before sending marketing emails.';
 if(channel==='WhatsApp'){
  const template=senderFor(env,user.id,channel)?.templates?.find(t=>t.id===body.whatsappTemplate);
  if(!template||items.some(i=>i.body!==template.body))reason='Select an approved WhatsApp template. Edited templates cannot be sent until approved.';
 }
 const review={ready:!reason,reason,excluded,allowance,businessAllowance:business,price,replyTo,brand,channel,attachments:assets.map(({object_key,...a})=>a),sendAt:body.sendAt||null,count:items.length,reviewFingerprint:fingerprint,testRecipient:user.email};
 if(url.pathname.endsWith('/review'))return json(review);
 if(!review.ready)return json({error:reason,...review},items.length>allowance.remaining?429:409);
 if(!testing&&body.reviewFingerprint!==fingerprint)return json({error:'Review the current recipients and message before queuing.'},409);
 if(typeof db.batch!=='function')return json({error:'Atomic group email storage is unavailable.'},503);
 const now=Date.now(),statements=[
 ...businessReservation(db,user.id,business,items.length,price.estimatedMicros,id),
  db.prepare('INSERT OR IGNORE INTO novatek_delivery_budget(day) VALUES (?)').bind(allowance.day),
  // CHECK aborts the entire transaction when another send has consumed the allowance.
  db.prepare('INSERT INTO novatek_email_campaigns(id,user_id,fingerprint,created,count) SELECT ?,?,?,?,CASE WHEN used+?<=20 THEN ? ELSE 0 END FROM novatek_delivery_budget WHERE day=?').bind(id,user.id,fingerprint,now,items.length,items.length,allowance.day),
  db.prepare('UPDATE novatek_delivery_budget SET used=used+? WHERE day=?').bind(items.length,allowance.day)
 ];
 for(const item of items){
  const deliveryId=await digest(user.id+':'+item.requestId),messageFingerprint=await digest(JSON.stringify([item.recipient,item.subject,item.body,item.sendAt]));
  statements.push(db.prepare('INSERT INTO novatek_delivery(id,user_id,fingerprint,recipient,subject,body,status,due,created) VALUES (?,?,?,?,?,?,?,?,?)').bind(deliveryId,user.id,messageFingerprint,item.recipient,item.subject,item.body,'queued',item.due,now));
  const token=Array.from(crypto.getRandomValues(new Uint8Array(32))).map(n=>n.toString(16).padStart(2,'0')).join('');
  const meta={channel,purpose:body.purpose,person:item.person,attachments,test:testing,testRecipient:testing?user.email.toLowerCase():null,price,whatsappTemplate:body.whatsappTemplate||null,unsubscribeUrl:publicCommOrigin(env)+'/api/messages/unsubscribe?token='+token};
  statements.push(db.prepare('INSERT INTO novatek_comm_delivery_meta(delivery_id,data) VALUES (?,?)').bind(deliveryId,JSON.stringify(meta)));
  if(channel==='Email')statements.push(db.prepare('INSERT INTO novatek_comm_unsubscribe(token_hash,owner,recipient,created) VALUES (?,?,?,?)').bind(await commHash(token),user.id,item.recipient,now));
  statements.push(db.prepare('INSERT INTO novatek_email_campaign_items(delivery_id,campaign_id,contact_id,request_id) VALUES (?,?,?,?)').bind(deliveryId,id,item.contactId,item.requestId));
  statements.push(subscriber?db.prepare('INSERT INTO novatek_subscriber_email_links(delivery_id,user_id,created) VALUES (?,?,?)').bind(deliveryId,user.id,now):db.prepare('INSERT INTO novatek_owner_email_links(delivery_id,created) VALUES (?,?)').bind(deliveryId,now));
 }
 try{await db.batch(statements)}catch{
  const existing=await db.prepare('SELECT fingerprint FROM novatek_email_campaigns WHERE id=? AND user_id=?').bind(id,user.id).first();
  if(existing?.fingerprint===fingerprint)return json({...await campaignStatus(db,id,user.id),alreadyQueued:true});
  if(items.length>Math.min((await emailAllowance(db)).remaining,(await businessAllowance(env,user.id)).remaining))return json({error:'The remaining allowance changed. No part of this group was queued.'},429);
  return json({error:'The group could not be queued. Refresh delivery status before trying again; a draft may already have been sent separately.'},409);
 }
 // Dispatch belongs to the existing background worker, not the browser request.
 return json(await campaignStatus(db,id,user.id));
}
