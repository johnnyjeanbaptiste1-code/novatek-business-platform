import {currencyCodes} from '../dist/currency-options.js';
import {environmentSubscription} from './subscriptions.js';
const verifiedRequests=new WeakMap();
export const authenticationAssurance=request=>verifiedRequests.get(request)?.aal||'aal1';
export const verifiedRequestUser=request=>verifiedRequests.get(request)?.user||null;
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export function authConfiguration(env){
 const enabled=env.AUTH_MODE==='supabase';
 const configured=enabled&&/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(env.SUPABASE_URL||'')&&/^sb_publishable_/.test(env.SUPABASE_PUBLISHABLE_KEY||'');
 return {enabled,configured,providers:configured?String(env.AUTH_PROVIDERS||'').split(',').filter(p=>['google','apple','custom:yahoo'].includes(p)):[],...(configured?{url:env.SUPABASE_URL,key:env.SUPABASE_PUBLISHABLE_KEY}:{})};
}
export async function authenticatedUser(request,env){
 if(verifiedRequests.has(request))return verifiedRequestUser(request);
 const config=authConfiguration(env);if(!config.configured)return null;
 const token=request.headers.get('Authorization');if(!/^Bearer [A-Za-z0-9._-]+$/.test(token||''))return null;
 try{const response=await fetch(config.url+'/auth/v1/user',{headers:{apikey:config.key,Authorization:token},signal:AbortSignal.timeout(10000)});
 if(!response.ok)return null;const user=await response.json();
 // Inspect assurance only after the identity service has validated this exact token.
 if(user.factors?.some(f=>f.status==='verified')){try{const claims=JSON.parse(atob(token.slice(7).split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));if(claims.aal!=='aal2')return null}catch{return null}}

 const identity=/^[a-f0-9-]{36}$/i.test(user.id||'')&&user.email_confirmed_at&&!user.is_anonymous?{id:user.id,email:user.email}:null;
 let aal='aal1';if(identity){try{const claims=JSON.parse(atob(token.slice(7).split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));if(claims.aal==='aal2')aal='aal2'}catch{}}
 verifiedRequests.set(request,{user:identity,aal});return identity;
 }catch{return null}
}
export function validBusinessProfile(p){
 if(!p||typeof p!=='object'||Array.isArray(p))return false;
 const required=['business','user','industry','email','currency','timeZone','locale'];
 const allowed=[...required,'legalName','website','phone','category','taxIdType','taxId','billingLine1','billingLine2','billingCity','billingRegion','billingPostal','billingCountry','shippingLine1','shippingLine2','shippingCity','shippingRegion','shippingPostal','shippingCountry','shippingSame','termsVersion'];
 if(Object.keys(p).some(k=>!allowed.includes(k))||required.some(k=>typeof p[k]!=='string'||!p[k].trim())||Object.entries(p).some(([k,v])=>k==='shippingSame'?typeof v!=='boolean':typeof v!=='string'||v.length>500))return false;
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email)||!currencyCodes.includes(p.currency)||p.termsVersion!=='2026-09-23')return false;
 if(p.website&&!/^https?:\/\//i.test(p.website))return false;
 try{new Intl.DateTimeFormat(p.locale,{timeZone:p.timeZone})}catch{return false}return true;
}
export function accountEntitlement(user,env){const owner=!!env.NOVATEK_OWNER_USER_ID&&user?.id===env.NOVATEK_OWNER_USER_ID;return owner?{role:'owner',plan:'Owner',unlimited:true,subscriptionRequired:false,monthlyFee:0}:{role:'customer',plan:null,unlimited:false,subscriptionRequired:true};}
export async function authEndpoint(request,env){
 const url=new URL(request.url);
 if(url.pathname==='/api/auth/config'&&request.method==='GET'){
  const config=authConfiguration(env);
  if(config.configured){try{const response=await fetch(config.url+'/auth/v1/settings',{headers:{apikey:config.key},signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error();const settings=await response.json();config.providers=['google','apple'].filter(p=>settings.external?.[p]===true);if(String(env.AUTH_PROVIDERS||'').split(',').includes('custom:yahoo'))config.providers.push('custom:yahoo')}catch{config.providers=[]}}
  return reply(config);
 }
 if(url.pathname!=='/api/auth/profile'||!['GET','PUT'].includes(request.method))return reply({error:'Not found'},404);
 const user=await authenticatedUser(request,env);if(!user)return reply({error:'Sign in and verify your email to continue.'},401);
 if(!env.DB)return reply({error:'Business profile storage is unavailable.'},503);
 try{
 await env.DB.prepare('CREATE TABLE IF NOT EXISTS novatek_profiles (user_id TEXT PRIMARY KEY, data TEXT NOT NULL, accepted_at TEXT NOT NULL)').run();
 if(request.method==='PUT'){
 if(request.headers.get('Origin')!==url.origin)return reply({error:'Invalid request origin.'},403);
 if(!request.headers.get('Content-Type')?.includes('application/json'))return reply({error:'Expected JSON.'},415);
 const raw=await request.text();if(raw.length>15000)return reply({error:'Profile is too large.'},413);
 let profile;try{profile=JSON.parse(raw)}catch{return reply({error:'Invalid profile.'},400)}
 if(!validBusinessProfile(profile))return reply({error:'Review the required business details and terms acknowledgment.'},400);
 await env.DB.prepare('INSERT INTO novatek_profiles (user_id,data,accepted_at) VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET data=excluded.data').bind(user.id,JSON.stringify(profile),new Date().toISOString()).run();
 }
 const row=await env.DB.prepare('SELECT data FROM novatek_profiles WHERE user_id=?').bind(user.id).first();
 const entitlement=accountEntitlement(user,env);if(!entitlement.unlimited){const subscription=await environmentSubscription(env,user.id);Object.assign(entitlement,{subscription,plan:subscription.active?subscription.plan:null,paidAccess:subscription.active,seats:subscription.active?subscription.seats:0})}return reply({user,entitlement,profile:row?JSON.parse(row.data):null});
 }catch{return reply({error:'Business profile storage is temporarily unavailable.'},503)}
}
