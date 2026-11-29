import {senderFor,commJson,commHash,communicationSchema,publicCommOrigin} from './communication-service.js';
export async function verifyMobileSignature(request,raw,token){
 if(!token||raw.length>64000||!request.headers.get('Content-Type')?.includes('application/x-www-form-urlencoded'))return false;
 const values=new URLSearchParams(raw);if([...values.keys()].some(k=>values.getAll(k).length!==1))return false;
 const payload=request.url+[...values.keys()].sort().map(k=>k+values.get(k)).join('');
 try{const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(token),{name:'HMAC',hash:'SHA-1'},false,['verify']);return await crypto.subtle.verify('HMAC',key,Uint8Array.from(atob(request.headers.get('X-Twilio-Signature')||''),c=>c.charCodeAt(0)),new TextEncoder().encode(payload))}catch{return false}
}
export async function mobileWebhook(request,env){
 if(request.method!=='POST')return commJson({error:'Method not allowed'},405);
 const raw=await request.text();if(!await verifyMobileSignature(request,raw,env.TWILIO_AUTH_TOKEN))return commJson({error:'Unverified event'},403);
 const fields=new URLSearchParams(raw);if(fields.get('AccountSid')!==env.TWILIO_ACCOUNT_SID)return commJson({error:'Wrong account'},403);
 await communicationSchema(env.DB);const channel=(fields.get('From')||'').startsWith('whatsapp:')?'WhatsApp':'SMS';
 if(new URL(request.url).pathname.endsWith('/inbound')){
  let owners=[];try{owners=Object.keys(JSON.parse(env.COMMUNICATION_SENDERS||'{}')).filter(owner=>senderFor(env,owner,channel)?.address===fields.get('To'))}catch{}
  if(owners.length!==1)return commJson({error:'Sender ownership is not verified'},409);
  const stop=fields.get('OptOutType')==='STOP'||/^(STOP|STOPALL|UNSUBSCRIBE|CANCEL|END|QUIT)$/i.test((fields.get('Body')||'').trim());
  if(stop){const recipient=(fields.get('From')||'').replace(/^whatsapp:/,'');if(!/^\+[1-9]\d{7,14}$/.test(recipient))return commJson({error:'Invalid sender'},400);await env.DB.prepare('INSERT INTO novatek_comm_optouts(owner,channel,recipient,reason,updated) VALUES (?,?,?,?,?) ON CONFLICT(owner,channel,recipient) DO UPDATE SET reason=excluded.reason,updated=excluded.updated').bind(owners[0],channel,recipient,'Recipient STOP',Date.now()).run()}
  return new Response('<Response/>',{headers:{'Content-Type':'text/xml'}});
 }
 const row=await env.DB.prepare('SELECT d.id,d.user_id,d.status,m.data FROM novatek_delivery d JOIN novatek_comm_delivery_meta m ON m.delivery_id=d.id WHERE d.provider_id=?').bind(fields.get('MessageSid')||'').first();
 if(row){const meta=JSON.parse(row.data),sender=senderFor(env,row.user_id,meta.channel),status=fields.get('MessageStatus');if(sender?.address!==fields.get('From'))return commJson({error:'Wrong sender'},403);
  const mapped={delivered:'delivered',read:'delivered',failed:'failed',undelivered:'failed',sent:'accepted'}[status];
  if(mapped)await env.DB.prepare("UPDATE novatek_delivery SET status=?,error=? WHERE id=? AND status NOT IN ('delivered','failed','canceled','blocked')").bind(mapped,mapped==='failed'?'Mobile delivery failed'+(fields.get('ErrorCode')?' ('+fields.get('ErrorCode').replace(/\D/g,'')+')':''):null,row.id).run();
 }
 return commJson({received:true});
}
export async function sendMobile(env,row,meta){
 const sender=senderFor(env,row.user_id,meta.channel);if(!sender?.approved||!env.TWILIO_ACCOUNT_SID||!env.TWILIO_AUTH_TOKEN)throw Error('Approved sender is unavailable');
 const form=new URLSearchParams({From:sender.address,To:(meta.channel==='WhatsApp'?'whatsapp:':'')+row.recipient,StatusCallback:publicCommOrigin(env)+'/api/messages/mobile/status'});
 if(meta.channel==='WhatsApp'){const template=sender.templates?.find(t=>t.id===meta.whatsappTemplate&&t.body===row.body);if(!template)throw Error('Approved template changed');form.set('ContentSid',template.id)}else form.set('Body',row.body+'\nReply STOP to opt out.');
 const response=await fetch('https://api.twilio.com/2010-04-01/Accounts/'+encodeURIComponent(env.TWILIO_ACCOUNT_SID)+'/Messages.json',{method:'POST',headers:{Authorization:'Basic '+btoa(env.TWILIO_ACCOUNT_SID+':'+env.TWILIO_AUTH_TOKEN),'Content-Type':'application/x-www-form-urlencoded'},body:form.toString(),signal:AbortSignal.timeout(15000)});
 const data=await response.json();if(!response.ok||!data.sid){await env.DB.prepare("UPDATE novatek_delivery SET status='failed',error=? WHERE id=?").bind('Mobile provider rejected the request. Review before creating a new send.',row.id).run();return}
 await env.DB.prepare("UPDATE novatek_delivery SET status='accepted',provider_id=?,error=NULL WHERE id=?").bind(data.sid,row.id).run();
}
