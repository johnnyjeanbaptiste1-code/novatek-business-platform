import {authenticatedUser} from './auth.js';
import {billingDatabase} from './billing-environment.js';
import {billingSchema} from './subscriptions.js';
import {billingEmailConfigured,billingEmailSchema} from './billing-email.js';
export async function notificationsEndpoint(request,env){
 const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
 if(request.method!=='GET')return reply({error:'Method not allowed'},405);
 const user=env.AUTH_MODE==='supabase'?await authenticatedUser(request,env):null;
 if(!user)return reply({error:'Sign in to view notifications.'},401);
 if(!env.DB)return reply({error:'Notifications unavailable.'},503);
 env={...env,DB:billingDatabase(env.DB,env)};await billingSchema(env.DB);if(env.STRIPE_MODE!=='live')await billingEmailSchema(env.DB);
 const admin=!!env.NOVATEK_OWNER_USER_ID&&user.id===env.NOVATEK_OWNER_USER_ID;
 const result=await env.DB.prepare('SELECT id,kind,detail,created FROM novatek_billing_notifications '+(admin?'':'WHERE user_id=? ')+'ORDER BY created DESC LIMIT 100').bind(...(admin?[]:[user.id])).all();
 const deliveries=await env.DB.prepare('SELECT l.notification_id,l.recipient,d.status FROM novatek_billing_email_links l JOIN novatek_delivery d ON d.id=l.delivery_id JOIN novatek_billing_notifications n ON n.id=l.notification_id '+(admin?'':'WHERE n.user_id=? AND l.recipient=? ')+'ORDER BY n.created DESC LIMIT 200').bind(...(admin?[]:[user.id,String(user.email||'').toLowerCase()])).all();
 return reply({notifications:(result.results||[]).map(r=>({...r,detail:JSON.parse(r.detail),emailDelivery:(deliveries.results||[]).filter(d=>d.notification_id===r.id).map(d=>({audience:d.recipient===env.BILLING_ALERT_EMAIL?'NovaTek':'Subscriber',status:d.status}))})),scope:admin?'NovaTek subscriptions':'Your subscription',emailConnected:billingEmailConfigured(env),emailMode:env.STRIPE_MODE==='live'?(billingEmailConfigured(env)?'live-billing':'not-activated'):'sandbox-allowlist'});
}
