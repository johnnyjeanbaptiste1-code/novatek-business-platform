import {billingDatabase,billingConnectionReady} from './billing-environment.js';
export function liveBillingEmailReady(env){
 return env.STRIPE_MODE==='live'&&billingConnectionReady(env)&&env.BILLING_EMAIL_ENABLED==='true'&&env.LIVE_BILLING_EMAIL_ENABLED==='true'&&Number.isFinite(Date.parse(env.LIVE_BILLING_EMAIL_START_AT||''))&&!!env.NOVATEK_OWNER_USER_ID&&/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(env.BILLING_ALERT_EMAIL||'')&&env.EMAIL_DELIVERY_ENABLED==='true'&&env.EMAIL_FROM==='info@novatekbusinesssolutions.com'&&(!!env.RESEND_API_KEY||typeof env.SEND_EMAIL==='function');
}
// Only server-created live billing links can authorize a non-test recipient.
// The public messaging endpoint cannot create these links or notifications.
export async function isLiveBillingDelivery(env,row){
 if(!liveBillingEmailReady(env)||row.user_id!==env.NOVATEK_OWNER_USER_ID)return false;
 const db=billingDatabase(env.DB,env);
 const link=await db.prepare('SELECT n.detail,n.created,c.email FROM novatek_billing_email_links l JOIN novatek_billing_notifications n ON n.id=l.notification_id LEFT JOIN novatek_billing_contacts c ON c.user_id=n.user_id WHERE l.delivery_id=? AND l.recipient=?').bind(row.id,row.recipient).first();
 if(!link||Date.parse(link.created)<Date.parse(env.LIVE_BILLING_EMAIL_START_AT)||!Number.isFinite(Date.parse(link.created)))return false;
 let detail;try{detail=JSON.parse(link.detail)}catch{return false}
 return detail.sandbox===false&&(row.recipient===String(env.BILLING_ALERT_EMAIL).toLowerCase()||row.recipient===link.email);
}
