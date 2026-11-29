import {authenticatedUser,authenticationAssurance} from './auth.js';
import {deliverySchema,processOutbox,configured,ownerEmailEnabled} from './message-delivery.js';
import {meteredAllowed} from './service-access.js';
import terms from './subscriber-terms.json' with {type:'json'};
import {subscriberPicker} from './subscriber-picker.js';

const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
export const subscriberDigest=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),b=>b.toString(16).padStart(2,'0')).join('');
export const signatureDisclosure='Electronic signing is voluntary and applies to this exact package only. You need a current browser, internet and email access, and the ability to save or print the document. You may request paper signing, an accessible copy, update your email or withdraw consent for future electronic records by contacting info@novatekbusinesssolutions.com. Withdrawal does not invalidate a signature already given. No separate electronic-signing fee applies. Review the agreement before signing. Signing does not authorize a payment or automatic renewal; any paid subscription requires separate checkout authorization.';
export const signatureChoices={consent:'I consent to electronic records and signing for this package and can access and retain it.',intent:'I have reviewed this exact agreement, intend my typed name to be my electronic signature, and am authorized to bind the subscriber business.',privacy:'I acknowledge the privacy notice, data restrictions and the disclosure that NovaTek is not a law firm and Johnny Jean-Baptiste is not a lawyer.'};
export const orderFields={business:'Subscriber legal name',address:'Subscriber address and jurisdiction',signer:'Authorized signer',title:'Signer title / capacity',recipient:'Verified signup email',industry:'Industry and permitted use',plan:'Plan and named-user allowance',fees:'Price, currency, tax and billing interval',renewal:'Renewal date, amount and cancellation terms',start:'Service start date',trial:'Trial dates or no trial',limits:'Storage and usage limits',addons:'Optional services and spending cap',support:'Support hours and time zone',data:'Approved data categories and people',restricted:'Restricted-data approvals or exclusions',services:'Enabled services and exclusions',locations:'Hosting and processing countries',backups:'Backup scope, frequency and retention',recovery:'Recovery objectives and tested limits',exports:'Export formats and included records',retention:'Retention exceptions and legal holds',security:'Access, encryption and incident controls',providers:'Provider register with roles, data, countries and safeguards',instruments:'Special legal instruments or none',exceptions:'Special agreed terms or none'};
const trim=v=>typeof v==='string'?v.trim():'';
export function validateSubscriberOrder(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Complete the subscriber details.');
 const out={};for(const [key,label]of Object.entries(orderFields)){const v=trim(raw[key]);if(!v||v.length>4000||/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(v))throw Error('Complete '+label+'.');out[key]=v;}
 out.recipient=out.recipient.toLowerCase();if(!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(out.recipient)||out.recipient.length>254)throw Error('Enter one valid subscriber email.');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(out.start)||!Number.isFinite(Date.parse(out.start+'T12:00:00Z'))||new Date(out.start+'T12:00:00Z').toISOString().slice(0,10)!==out.start)throw Error('Choose a valid service start date.');
 if(out.signer.length<2||out.signer.length>150||out.business.length>300||out.title.length>150)throw Error('Review the business and signer names.');return out;
}
export function subscriberDocument(order,reviewedTerms){return [
 'NOVATEK BUSINESS SOLUTIONS INC.\nSUBSCRIBER ONBOARDING AGREEMENT',
 'Provider contact section\nJohnny Jean-Baptiste, MBA · Founder & CEO\nNovaTek Business Solutions Inc.\ninfo@novatekbusinesssolutions.com · 866-576-2808\n4000 N State Rd 7, Ste 406, Lauderdale Lakes, FL 33319\nhttps://app.novatekbusinesssolutions.com/',
 'NovaTek is not a law firm. Johnny Jean-Baptiste is not a lawyer. No legal advice, representation or attorney–client relationship is provided.',
 'SUBSCRIBER ORDER AND SERVICE SCHEDULE\n'+Object.entries(orderFields).map(([key,label])=>label+': '+order[key]).join('\n\n'),
 'This individualized package supersedes inconsistent general website terms only for this subscriber’s agreed scope. It does not activate a provider connection, charge a card or authorize renewal. Paid checkout consent is separate.',
 reviewedTerms,
 'ELECTRONIC SIGNATURE DISCLOSURE\n'+signatureDisclosure,
 'AFFIRMATIVE SIGNATURE CHOICES\n'+Object.values(signatureChoices).join('\n'),
 'Document language: English. Obtain clarification or a reviewed translation before signing if needed. Interface translations do not translate this agreement.'
].join('\n\n');}
export async function subscriberSchema(db){
 await db.prepare('CREATE TABLE IF NOT EXISTS novatek_subscriber_packages(id TEXT PRIMARY KEY,owner TEXT NOT NULL,recipient TEXT NOT NULL,business TEXT NOT NULL,order_data TEXT NOT NULL,document TEXT NOT NULL,hash TEXT NOT NULL,version TEXT NOT NULL,created TEXT NOT NULL,expires TEXT NOT NULL,status TEXT NOT NULL,signer TEXT,signature TEXT,signer_title TEXT,signing_date TEXT,signed_at TEXT,consent TEXT)').run();
 await db.prepare('CREATE INDEX IF NOT EXISTS novatek_subscriber_packages_recipient ON novatek_subscriber_packages(recipient,created)').run();
 await deliverySchema(db);
}
export function validSigningDate(value,now=Date.now()){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const n=Date.parse(value+'T12:00:00Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===value&&Math.abs(n-now)<=36*3600000;
}
const signatureBlock='Best regards,\nJohnny Jean-Baptiste, MBA\nFounder & CEO\nNovaTek Business Solutions Inc.\nEmail: info@novatekbusinesssolutions.com\nPhone: 866-576-2808\nWebsite: https://app.novatekbusinesssolutions.com/\n4000 N State Rd 7, Ste 406\nLauderdale Lakes, FL 33319';
export function subscriberMail(row,kind){
 const link='https://demo.novatekbusinesssolutions.com/subscriber-onboarding.html?id='+encodeURIComponent(row.id);
 const signed=kind==='receipt';return {subject:signed?'Your signed NovaTek subscriber agreement':'Your NovaTek onboarding package — review and sign',body:[signed?'Your signature was recorded. You can download the exact agreement and signature receipt using the secure link below.':'Welcome to NovaTek. Please review your completed subscriber onboarding package, check the consent boxes, type your legal name as your signature and confirm the signing date.', 'Business: '+row.business, signed?'Signed by: '+row.signature+'\nSigning date: '+row.signing_date+'\nRecorded acceptance time (UTC): '+row.signed_at:'Sign in or create your NovaTek account using the invited email: '+row.recipient,link,'The link alone does not grant access. Only the invited verified account and NovaTek owner can view this package.','This agreement does not charge you or automatically enroll you in a paid plan.',signatureBlock].join('\n\n')};
}
async function emailState(env,row,kind){return await env.DB.prepare('SELECT d.id,d.status,d.error FROM novatek_subscriber_package_email_links l JOIN novatek_delivery d ON d.id=l.delivery_id WHERE l.package_id=? AND l.kind=?').bind(row.id,kind).first();}
export async function queueSubscriberMail(env,row,kind){
 let old=await emailState(env,row,kind);if(old){if(old.status==='queued')await processOutbox(env,old.id);return await emailState(env,row,kind);}
 if(!ownerEmailEnabled(env,row.owner)||!meteredAllowed(env,row.owner)||!configured(env))return {status:'not_sent',error:'Owner email delivery is not enabled. The package is saved; use its secure link.'};
 const id=await subscriberDigest('subscriber-onboarding:'+row.id+':'+kind),mail=subscriberMail(row,kind),now=Date.now(),day=new Date(now).toISOString().slice(0,10);
 // A reserving record prevents concurrent requests from consuming or sending twice.
 await env.DB.batch([env.DB.prepare("INSERT OR IGNORE INTO novatek_delivery(id,user_id,fingerprint,recipient,subject,body,status,due,created) VALUES (?,?,?,?,?,?,'reserving',?,?)").bind(id,row.owner,id,row.recipient,mail.subject,mail.body,now,now),env.DB.prepare('INSERT OR IGNORE INTO novatek_subscriber_package_email_links(delivery_id,package_id,kind) VALUES (?,?,?)').bind(id,row.id,kind),env.DB.prepare('INSERT OR IGNORE INTO novatek_owner_email_links(delivery_id,created) VALUES (?,?)').bind(id,now)]);
 const claim=await env.DB.prepare("UPDATE novatek_delivery SET status='budgeting' WHERE id=? AND status='reserving'").bind(id).run();
 if(claim.meta.changes){await env.DB.prepare('INSERT OR IGNORE INTO novatek_delivery_budget(day) VALUES (?)').bind(day).run();const budget=await env.DB.prepare('UPDATE novatek_delivery_budget SET used=used+1 WHERE day=? AND used<20').bind(day).run();await env.DB.prepare('UPDATE novatek_delivery SET status=?,error=? WHERE id=? AND status=?').bind(budget.meta.changes?'queued':'blocked',budget.meta.changes?null:'Daily email cap reached. Share the secure link or contact support.',id,'budgeting').run();}
 await processOutbox(env,id);return await emailState(env,row,kind);
}
export async function subscriberEndpoint(request,env){
 const url=new URL(request.url),path=url.pathname,id=url.searchParams.get('id');
 if(!['GET','POST'].includes(request.method))return reply({error:'Method not allowed.'},405);
 if(request.method==='POST'&&(request.headers.get('Origin')!==url.origin||!request.headers.get('Content-Type')?.includes('application/json')))return reply({error:'Invalid request origin or content type.'},403);
 const user=await authenticatedUser(request,env);if(!user)return reply({error:'Sign in with the invited email and verify your account.',signIn:true},401);
 if(!env.DB)return reply({error:'Agreement storage is unavailable.'},503);
 await subscriberSchema(env.DB);const owner=!!env.NOVATEK_OWNER_USER_ID&&env.NOVATEK_OWNER_USER_ID===user.id;
 if(request.method==='GET'){
  if(url.searchParams.has('picker')||url.searchParams.has('profile')){
   if(!owner||authenticationAssurance(request)!=='aal2')return reply({error:'Only the NovaTek platform owner with authenticator verification can load subscriber profiles.'},403);
   const data=await subscriberPicker(env,url);return reply(data,data.error?404:200);
  }
  if(!id){const rows=await env.DB.prepare(owner?'SELECT id,business,recipient,created,status,expires FROM novatek_subscriber_packages WHERE owner=? ORDER BY created DESC LIMIT 100':'SELECT id,business,recipient,created,status,expires FROM novatek_subscriber_packages WHERE recipient=? ORDER BY created DESC LIMIT 100').bind(owner?user.id:String(user.email).toLowerCase()).all();return reply({owner,email:user.email,records:rows.results||[],...(owner?{template:terms,fields:orderFields}:{}),disclosure:signatureDisclosure,choices:signatureChoices});}
  const row=await env.DB.prepare('SELECT * FROM novatek_subscriber_packages WHERE id=?').bind(id).first();if(!row||!owner&&row.recipient!==String(user.email).toLowerCase())return reply({error:'Package unavailable for this account.'},404);
  return reply({...row,owner,canSign:row.recipient===String(user.email).toLowerCase()&&row.status==='Awaiting signature'&&Date.parse(row.expires)>Date.now(),disclosure:signatureDisclosure,choices:signatureChoices,mail:{invitation:await emailState(env,row,'invitation'),receipt:await emailState(env,row,'receipt')}});
 }
 let body;try{const raw=await request.text();if(raw.length>160000)return reply({error:'Package too large.'},413);body=JSON.parse(raw);if(!body||typeof body!=='object'||Array.isArray(body))throw Error();}catch{return reply({error:'Invalid request.'},400);}
 if(path.endsWith('/prepare')){
  if(!owner)return reply({error:'Only the NovaTek platform owner can issue subscriber agreements.'},403);
  if(authenticationAssurance(request)!=='aal2')return reply({error:'Use your authenticator before issuing a subscriber agreement.'},403);
  let order;try{order=validateSubscriberOrder(body.order)}catch(e){return reply({error:e.message},400);}
  if(body.reviewed!==true||body.commitments!==true||!/^[-a-zA-Z0-9]{16,64}$/.test(body.id||'')||typeof body.terms!=='string'||body.terms.length<1000||body.terms.length>90000||/DRAFT FOR (LEGAL|REVIEW)|_{5,}/i.test(body.terms))return reply({error:'Review the completed package and confirm its terms and operational commitments before issuing it.'},400);
  const document=subscriberDocument(order,body.terms.trim()),hash=await subscriberDigest(document),existing=await env.DB.prepare('SELECT * FROM novatek_subscriber_packages WHERE id=?').bind(body.id).first();
  if(existing)return existing.owner===user.id&&existing.hash===hash?reply({id:existing.id,hash:existing.hash,status:existing.status}):reply({error:'This version is already prepared. Create a new version to make changes.'},409);
  const now=new Date().toISOString(),expires=new Date(Date.now()+30*86400000).toISOString();
  await env.DB.prepare("INSERT INTO novatek_subscriber_packages(id,owner,recipient,business,order_data,document,hash,version,created,expires,status) VALUES (?,?,?,?,?,?,?,?,?,?,'Awaiting signature')").bind(body.id,user.id,order.recipient,order.business,JSON.stringify(order),document,hash,terms.version,now,expires).run();return reply({id:body.id,hash,status:'Awaiting signature'});
 }
 const row=id?await env.DB.prepare('SELECT * FROM novatek_subscriber_packages WHERE id=?').bind(id).first():null;
 if(!row||!owner&&row.recipient!==String(user.email).toLowerCase())return reply({error:'Package unavailable for this account.'},404);
 if(path.endsWith('/email')||path.endsWith('/revoke')){
  if(!owner||authenticationAssurance(request)!=='aal2')return reply({error:'Only the authenticated NovaTek owner can send or revoke a request.'},403);
  if(path.endsWith('/email')){if(body.confirm!==true)return reply({error:'Review and confirm the email recipient.'},400);if(!['Signed','Awaiting signature'].includes(row.status)||row.status!=='Signed'&&Date.parse(row.expires)<=Date.now())return reply({error:'This package is no longer available for signing.'},409);return reply({mail:await queueSubscriberMail(env,row,row.status==='Signed'?'receipt':'invitation')});}
  const result=await env.DB.prepare("UPDATE novatek_subscriber_packages SET status='Revoked' WHERE id=? AND status='Awaiting signature'").bind(id).run();return result.meta.changes?reply({status:'Revoked'}):reply({error:'Only unsigned requests can be revoked.'},409);
 }
 if(!path.endsWith('/sign'))return reply({error:'Not found.'},404);
 if(row.recipient!==String(user.email).toLowerCase())return reply({error:'Only the invited subscriber can sign.'},403);
 if(row.status==='Signed')return row.signer===user.id?reply({status:'Signed',signedAt:row.signed_at}):reply({error:'Already signed.'},409);
 if(row.status!=='Awaiting signature'||Date.parse(row.expires)<=Date.now())return reply({error:'This request expired or was revoked.'},409);
 const name=trim(body.name),title=trim(body.title),order=JSON.parse(row.order_data);
 if(body.hash!==row.hash||body.consent!==true||body.intent!==true||body.privacy!==true||name.length<2||name.length>150||name.normalize('NFKC').toLowerCase()!==order.signer.normalize('NFKC').toLowerCase()||!title||title.length>150||!validSigningDate(body.date))return reply({error:'Use the named signer’s full legal name, complete the consent boxes and confirm today’s signing date. Ask NovaTek to correct the package if the signer is wrong.'},400);
 const now=new Date().toISOString(),consent=JSON.stringify({version:'subscriber-esign-2026-10-03-v1',disclosure:signatureDisclosure,choices:signatureChoices,consent:true,intent:true,privacy:true,email:user.email,verifiedUser:user.id,assurance:authenticationAssurance(request),signingDate:body.date,acceptedAt:now,paymentAuthorized:false});
 const result=await env.DB.prepare("UPDATE novatek_subscriber_packages SET status='Signed',signer=?,signature=?,signer_title=?,signing_date=?,signed_at=?,consent=? WHERE id=? AND status='Awaiting signature' AND hash=? AND expires>?").bind(user.id,name,title,body.date,now,consent,id,row.hash,now).run();
 if(!result.meta.changes)return reply({error:'The request changed. Refresh before continuing.'},409);
 let mail;try{mail=await queueSubscriberMail(env,{...row,signature:name,signing_date:body.date,signed_at:now},'receipt')}catch{mail={status:'not_sent',error:'Your signature is saved. Email is unavailable; download the signed copy here.'};}
 return reply({status:'Signed',signedAt:now,mail});
}
