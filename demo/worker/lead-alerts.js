import {meteredDenied} from './service-access.js';
import {deliverySchema,processOutbox} from './message-delivery.js';
const recipients=['info@novatekbusinesssolutions.com','johnnyjeanbaptiste1@gmail.com'];
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
const digest=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))).map(x=>x.toString(16).padStart(2,'0')).join('');
export function validateLead(body){
 if(!body||body.consent!==true||body.website)throw Error('Confirm permission to share your inquiry with NovaTek.');
 const data={};for(const [key,max] of Object.entries({name:120,email:254,phone:40,company:160,reason:180,subject:180,message:5000})){
  if(body[key]!==undefined&&typeof body[key]!=='string')throw Error('Invalid inquiry.');
  data[key]=(body[key]||'').trim();if(data[key].length>max||(key!=='message'&&/[\r\n]/.test(data[key])))throw Error('Check your contact details.');
 }
 data.email=data.email.toLowerCase();if(!data.name||!data.message||!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(data.email))throw Error('Enter your name, email and message.');
 return data;
}
export async function leadEndpoint(request,env){
 if(request.method!=='POST')return json({error:'Method not allowed.'},405);
 if(request.headers.get('Origin')!==new URL(request.url).origin)return json({error:'Invalid request origin.'},403);
 return meteredDenied();
 if(env.LEAD_ALERTS_ENABLED!=='true'||env.EMAIL_DELIVERY_ENABLED!=='true'||!env.RESEND_API_KEY||!env.DB||env.EMAIL_FROM!=='info@novatekbusinesssolutions.com'||!recipients.every(r=>String(env.EMAIL_TEST_RECIPIENTS||'').split(',').map(v=>v.trim().toLowerCase()).includes(r)))return json({error:'Online inquiry delivery is not connected yet. Please use Open email draft or Copy inquiry.'},503);
 if(!request.headers.get('Content-Type')?.includes('application/json'))return json({error:'Expected JSON.'},415);
 const raw=await request.text();if(raw.length>12000)return json({error:'Inquiry too large.'},413);
 let lead;try{lead=validateLead(JSON.parse(raw))}catch(e){return json({error:e.message},400)}
 await deliverySchema(env.DB);
 const now=Date.now(),day=new Date(now).toISOString().slice(0,10),fingerprint=await digest(day+JSON.stringify(lead));
 // Duplicate submissions on the same day reuse the same delivery records.
 const firstId='lead-'+await digest(fingerprint+recipients[0]);
 if(!await env.DB.prepare('SELECT id FROM novatek_delivery WHERE id=?').bind(firstId).first()){
  await env.DB.prepare('INSERT OR IGNORE INTO novatek_delivery_budget(day,used) VALUES (?,0)').bind('leads:'+day).run();
  const claimed=await env.DB.prepare('UPDATE novatek_delivery_budget SET used=used+1 WHERE day=? AND used<10').bind('leads:'+day).run();
  if(!claimed.meta.changes)return json({error:'Online inquiries are temporarily at capacity. Please use Open email draft.'},429);
 }
 const text=`New website inquiry — contact details supplied by the visitor, not independently verified.\n\nName: ${lead.name}\nEmail: ${lead.email}\nPhone: ${lead.phone||'Not provided'}\nCompany: ${lead.company||'Not provided'}\nReason: ${lead.reason||'General inquiry'}\nSubject: ${lead.subject||'General inquiry'}\nSubmitted: ${new Date(now).toISOString()}\nSource: NovaTek contact form\n\n${lead.message}\n\nThe visitor requested a response and agreed to share this inquiry with NovaTek. This is not marketing consent or proof of an anonymous page visit.`;
 const states=[];
 for(const recipient of recipients){
  const id='lead-'+await digest(fingerprint+recipient);
  await env.DB.prepare('INSERT OR IGNORE INTO novatek_delivery(id,user_id,fingerprint,recipient,subject,body,status,due,created) VALUES (?,?,?,?,?,?,?,?,?)').bind(id,'novatek-lead-alert',fingerprint,recipient,'New inquiry from '+lead.name,text,'queued',now,now).run();
  await processOutbox(env,id);
  states.push((await env.DB.prepare('SELECT status FROM novatek_delivery WHERE id=?').bind(id).first()).status);
 }
 if(states.every(s=>['accepted','delivered'].includes(s)))return json({status:'submitted',message:'Your inquiry was submitted to NovaTek. Thank you.'});
 return json({status:'pending',message:'Your inquiry was saved, but email delivery is not confirmed. Please contact info@novatekbusinesssolutions.com if your request is urgent.'},202);
}
