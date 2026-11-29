import {billingDatabase} from './billing-environment.js';
import {liveBillingEmailReady} from './billing-email-policy.js';
import {billingSchema} from './subscriptions.js';
import {deliverySchema,processOutbox} from './message-delivery.js';
const list=v=>String(v||'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean);
const hash=async v=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)))).map(b=>b.toString(16).padStart(2,'0')).join('');
export function billingEmailConfigured(env){return liveBillingEmailReady(env)||env.BILLING_EMAIL_ENABLED==='true'&&env.STRIPE_MODE==='sandbox'&&env.METERED_OWNER_TEST_ENABLED==='true'&&!!env.NOVATEK_OWNER_USER_ID&&env.EMAIL_DELIVERY_ENABLED==='true'&&env.EMAIL_FROM==='info@novatekbusinesssolutions.com'&&(!!env.RESEND_API_KEY||typeof env.SEND_EMAIL==='function')&&Number.isFinite(Date.parse(env.BILLING_EMAIL_START_AT||''))&&list(env.EMAIL_TEST_RECIPIENTS).includes(String(env.BILLING_ALERT_EMAIL||'').toLowerCase())}
export async function billingEmailSchema(db){
 await deliverySchema(db);
 if(db.productionBilling)return;
 await billingSchema(db);
 await db.prepare('CREATE TABLE IF NOT EXISTS novatek_billing_contacts(user_id TEXT PRIMARY KEY,email TEXT NOT NULL,locale TEXT NOT NULL)').run();
 await db.prepare('CREATE TABLE IF NOT EXISTS novatek_billing_email_links(notification_id TEXT NOT NULL,recipient TEXT NOT NULL,delivery_id TEXT NOT NULL,PRIMARY KEY(notification_id,recipient))').run();
}
export async function rememberBillingContact(env,user){
 if(!env.DB.productionBilling)await billingEmailSchema(env.DB);
 if(!user.email)return;
 let locale='en';try{const r=await env.DB.prepare('SELECT data FROM novatek_profiles WHERE user_id=?').bind(user.id).first();locale=JSON.parse(r?.data||'{}').locale||'en'}catch{}
 await env.DB.prepare('INSERT INTO novatek_billing_contacts VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET email=excluded.email,locale=excluded.locale').bind(user.id,String(user.email).toLowerCase(),locale).run();
}
const copy={
 en:{title:'Subscription update',test:'Sandbox test only. No real money was charged.',plan:'Plan',cycle:'Billing cycle',state:'Status',end:'Billing period ends (UTC)',cancel:'Cancellation scheduled',review:'Review your subscription',month:'Monthly',year:'Annual',active:'Active',past_due:'Payment overdue',canceled:'Canceled',trialing:'Trial',yes:'Yes',no:'No',regards:'Best regards'},
 fr:{title:'Mise à jour de votre abonnement',test:'Test uniquement. Aucun montant réel n’a été débité.',plan:'Offre',cycle:'Cycle de facturation',state:'Statut',end:'Fin de période (UTC)',cancel:'Résiliation programmée',review:'Consulter votre abonnement',month:'Mensuel',year:'Annuel',active:'Actif',past_due:'Paiement en retard',canceled:'Résilié',trialing:'Essai',yes:'Oui',no:'Non',regards:'Cordialement'},
 ht:{title:'Mizajou abònman',test:'Tès sèlman. Pa gen lajan reyèl ki chaje.',plan:'Plan',cycle:'Sik peman',state:'Estati',end:'Fen peryòd peman (UTC)',cancel:'Anilasyon pwograme',review:'Gade abònman ou',month:'Chak mwa',year:'Chak ane',active:'Aktif',past_due:'Peman an reta',canceled:'Anile',trialing:'Esè',yes:'Wi',no:'Non',regards:'Avèk respè'},
 es:{title:'Actualización de suscripción',test:'Solo prueba. No se ha cobrado dinero real.',plan:'Plan',cycle:'Ciclo de facturación',state:'Estado',end:'Fin del período (UTC)',cancel:'Cancelación programada',review:'Revisar su suscripción',month:'Mensual',year:'Anual',active:'Activa',past_due:'Pago pendiente',canceled:'Cancelada',trialing:'Prueba',yes:'Sí',no:'No',regards:'Saludos cordiales'}
};
export function billingEmailText(detail,locale='en'){
 const lang=String(locale).split('-')[0],c=copy[lang]||copy.en;
 const end=detail.periodEnd?new Intl.DateTimeFormat(lang in copy?lang:'en',{dateStyle:'medium',timeStyle:'short',timeZone:'UTC'}).format(new Date(detail.periodEnd*1000)):'—';
 return {subject:c.title,body:[c.title,...(detail.sandbox===false?[]:[c.test]),'',`${c.plan}: ${detail.plan||'—'}`,`${c.cycle}: ${c[detail.cycle]||detail.cycle||'—'}`,`${c.state}: ${c[detail.status]||detail.status||'—'}`,`${c.end}: ${end}`,`${c.cancel}: ${detail.cancelAtPeriodEnd?c.yes:c.no}`,'',`${c.review}: https://demo.novatekbusinesssolutions.com/?view=Billing`,'',c.regards+',','Johnny Jean-Baptiste, MBA','Founder & CEO','NovaTek Business Solutions Inc.','Email: info@novatekbusinesssolutions.com','Phone: 866-576-2808','Website: https://app.novatekbusinesssolutions.com/','4000 N State Rd 7, Ste 406','Lauderdale Lakes, FL 33319'].join('\n')};
}
export async function processBillingEmails(env){
 if(!env.DB||!billingEmailConfigured(env))return {enabled:false,checked:0};
 env={...env,DB:billingDatabase(env.DB,env)};
 await billingEmailSchema(env.DB);
 const live=env.STRIPE_MODE==='live';
 // Only new transitions are eligible; enabling this feature never sends the historical backlog.
 const allowed=list(env.EMAIL_TEST_RECIPIENTS),invited=list(env.BILLING_TEST_USER_IDS),ownerEmail=String(env.BILLING_ALERT_EMAIL).toLowerCase();
 if(!live&&!invited.length)return {enabled:true,checked:0};
 const rows=live
  ?await env.DB.prepare(`SELECT n.* FROM novatek_billing_notifications n LEFT JOIN novatek_billing_contacts c ON c.user_id=n.user_id WHERE n.created>=? AND (NOT EXISTS(SELECT 1 FROM novatek_billing_email_links l WHERE l.notification_id=n.id AND l.recipient=?) OR (c.email IS NOT NULL AND NOT EXISTS(SELECT 1 FROM novatek_billing_email_links l WHERE l.notification_id=n.id AND l.recipient=c.email)) OR EXISTS(SELECT 1 FROM novatek_billing_email_links l JOIN novatek_delivery d ON d.id=l.delivery_id WHERE l.notification_id=n.id AND d.status='queued')) ORDER BY n.created LIMIT 5`).bind(env.LIVE_BILLING_EMAIL_START_AT,ownerEmail).all()
  :await env.DB.prepare(`SELECT n.* FROM novatek_billing_notifications n LEFT JOIN novatek_billing_contacts c ON c.user_id=n.user_id WHERE n.created>=? AND n.user_id IN (${invited.map(()=>'?').join(',')}) AND (NOT EXISTS(SELECT 1 FROM novatek_billing_email_links l WHERE l.notification_id=n.id AND l.recipient=?) OR (c.email IN (${allowed.map(()=>'?').join(',')}) AND NOT EXISTS(SELECT 1 FROM novatek_billing_email_links l WHERE l.notification_id=n.id AND l.recipient=c.email)) OR EXISTS(SELECT 1 FROM novatek_billing_email_links l JOIN novatek_delivery d ON d.id=l.delivery_id WHERE l.notification_id=n.id AND d.status='queued')) ORDER BY n.created LIMIT 5`).bind(env.BILLING_EMAIL_START_AT,...invited,ownerEmail,...allowed).all();
 let checked=0;
 for(const n of rows.results||[]){
  if(!live&&!list(env.BILLING_TEST_USER_IDS).includes(n.user_id.toLowerCase()))continue;
  let detail;try{detail=JSON.parse(n.detail)}catch{continue}if(detail.sandbox!==!live)continue;
  const contact=await env.DB.prepare('SELECT email,locale FROM novatek_billing_contacts WHERE user_id=?').bind(n.user_id).first();
  const recipients=new Map([[String(env.BILLING_ALERT_EMAIL).toLowerCase(),'en']]);
  if(contact?.email)recipients.set(contact.email,contact.locale);
  for(const [recipient,locale] of recipients){
   if(!live&&!list(env.EMAIL_TEST_RECIPIENTS).includes(recipient))continue;
   const id=await hash((live?'billing-live:':'billing:')+n.id+':'+recipient),m=billingEmailText(detail,locale),now=Date.now();
   if(recipient===ownerEmail&&contact?.email)m.body='Subscriber: '+contact.email+'\n\n'+m.body;
   const inserted=await env.DB.prepare("INSERT OR IGNORE INTO novatek_delivery(id,user_id,fingerprint,recipient,subject,body,status,due,created) VALUES (?,?,?,?,?,?,'reserving',?,?)").bind(id,env.NOVATEK_OWNER_USER_ID,id,recipient,m.subject,m.body,now,now).run();
   await env.DB.prepare('INSERT OR IGNORE INTO novatek_billing_email_links VALUES (?,?,?)').bind(n.id,recipient,id).run();
   if(inserted.meta.changes){
    const day=new Date(now).toISOString().slice(0,10);
    await env.DB.prepare('INSERT OR IGNORE INTO novatek_delivery_budget(day) VALUES (?)').bind(day).run();
    const reserved=await env.DB.prepare('UPDATE novatek_delivery_budget SET used=used+1 WHERE day=? AND used<20').bind(day).run();
    await env.DB.prepare('UPDATE novatek_delivery SET status=?,error=? WHERE id=? AND status=?').bind(reserved.meta.changes?'queued':'blocked',reserved.meta.changes?null:'Daily email cap reached. Review the delivery queue.',id,'reserving').run();
   }
   await processOutbox(env,id);checked++;
  }
 }
 return {enabled:true,checked};
}
