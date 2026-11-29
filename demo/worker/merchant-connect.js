import Stripe from 'stripe';
import {authenticatedUser,authenticationAssurance} from './auth.js';

const reply=(body,status=200,headers={})=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','Referrer-Policy':'no-referrer',...headers}});
const cookieName='__Host-novatek-connect';
const cookie=(value,age=900)=>`${cookieName}=${value}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;
const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),v=>v.toString(16).padStart(2,'0')).join('');
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');
const fail=(message,status=409)=>Object.assign(Error(message),{status});

export async function merchantSchema(db){
 await db.prepare(`CREATE TABLE IF NOT EXISTS novatek_merchant_connections(owner TEXT PRIMARY KEY,account TEXT NOT NULL UNIQUE,mode TEXT NOT NULL,business TEXT NOT NULL,status TEXT NOT NULL,created INTEGER NOT NULL,checked INTEGER NOT NULL)`).run();
 await db.prepare(`CREATE TABLE IF NOT EXISTS novatek_merchant_oauth(state_hash TEXT PRIMARY KEY,owner TEXT NOT NULL,browser_hash TEXT NOT NULL,mode TEXT NOT NULL,created INTEGER NOT NULL,expires INTEGER NOT NULL,used INTEGER NOT NULL DEFAULT 0,account TEXT,business TEXT)`).run();
}
export function connectConfig(env){
 let origin;try{const u=new URL(env.STRIPE_CONNECT_ORIGIN);if(u.protocol==='https:'&&u.origin===env.STRIPE_CONNECT_ORIGIN&&!u.username&&!u.password)origin=u.origin}catch{}
 const mode=env.STRIPE_MODE==='live'?'live':env.STRIPE_MODE==='sandbox'?'sandbox':null;
 const key=env.STRIPE_CONNECT_KEY||env.STRIPE_RESTRICTED_KEY;
 const configured=!!(origin&&mode&&/^ca_[A-Za-z0-9]+$/.test(env.STRIPE_CONNECT_CLIENT_ID||'')&&/^acct_[A-Za-z0-9]+$/.test(env.STRIPE_ACCOUNT_ID||'')&&(mode==='live'?/^(rk|sk)_live_/:/^(rk|sk)_test_/).test(key||''));
 return {configured,enabled:configured&&env.STRIPE_CONNECT_ENABLED==='true',origin,mode,key,oauthKey:env.STRIPE_CONNECT_OAUTH_SECRET||key,redirect:origin+'/api/merchant-payments/callback'};
}
function stripeClient(env){const c=connectConfig(env);if(!c.configured)throw fail('Stripe account connection is awaiting server configuration.',503);return new Stripe(c.key,{apiVersion:'2026-08-26.dahlia',httpClient:Stripe.createFetchHttpClient(),maxNetworkRetries:0,timeout:15000});}
// The dedicated OAuth credential is never used for account reads, billing,
// checkout, payments, transfers, or payouts. Expose only the token operation.
function oauthClient(env,dependencies){
 if(dependencies.oauth)return dependencies.oauth;
 if(dependencies.stripe)return dependencies.stripe.oauth;
 const c=connectConfig(env);
 if(!(c.mode==='live'?/^(sk|rk)_live_/:/^(sk|rk)_test_/).test(c.oauthKey||''))throw fail('Stripe OAuth credentials do not match the configured mode.',503);
 const client=new Stripe(c.oauthKey,{apiVersion:'2026-08-26.dahlia',httpClient:Stripe.createFetchHttpClient(),maxNetworkRetries:0,timeout:15000});
 return {token:params=>client.oauth.token(params)};
}
export function merchantSummary(account){
 if(!/^acct_[A-Za-z0-9]+$/.test(account?.id||'')||account.deleted)throw fail('This Stripe account is unavailable.');
 return {id:account.id,business:String(account.business_profile?.name||account.company?.name||account.settings?.dashboard?.display_name||'Stripe business').slice(0,200),country:account.country||'',currency:account.default_currency||'',chargesEnabled:account.charges_enabled===true,payoutsEnabled:account.payouts_enabled===true,detailsSubmitted:account.details_submitted===true,requirementsDue:(account.requirements?.currently_due||[]).length,disabledReason:account.requirements?.disabled_reason||null};
}
async function platformReady(stripe,env){const a=await stripe.accounts.retrieve();if(a.id!==env.STRIPE_ACCOUNT_ID)throw fail('The payment connection belongs to a different platform account.',503);}
// An intentionally invalid code checks server authentication without creating an
// authorization, consuming a customer code, or changing a payment destination.
export async function oauthCredentialReady(stripe,key){
 try{await stripe.oauth.token({grant_type:'authorization_code',code:'novatek_invalid_preflight',client_secret:key});}catch(error){
  if(error?.type==='StripeInvalidGrantError'||error?.raw?.error==='invalid_grant'||error?.raw?.type==='invalid_grant')return;
  const message=String(error?.message||'');
  const reason=/restrict/i.test(message)?'restricted_key':/permission|scope/i.test(message)?'permissions':/invalid.*key|key.*invalid/i.test(message)?'invalid_key':/client.*secret|secret.*client/i.test(message)?'client_secret':'unclassified';
  // Only the dummy-code preflight may log a redacted explanation. It never
  // processes a customer's authorization code or personal information.
  const detail=message.replace(/https?:\/\/\S+|\S+@\S+|[A-Za-z0-9_+=\/-]{12,}/g,'[redacted]').slice(0,240);
  console.error('merchant_connect_preflight_failed',JSON.stringify({reason,detail,type:/^[A-Za-z0-9_]{1,80}$/.test(error?.type||'')?error.type:undefined,status:Number.isInteger(error?.statusCode)?error.statusCode:undefined}));
  throw fail('NovaTek’s Stripe connection needs a server configuration correction. Please contact NovaTek support; repeating sign-in will not resolve it. Your Stripe account has not been changed.',503);
 }
 throw fail('Stripe connection verification returned an unexpected response. Please contact NovaTek support.',503);
}
function redirect(config,result){return new Response(null,{status:303,headers:{Location:config.origin+'/merchant-payments.html?connection='+result,'Cache-Control':'no-store','Referrer-Policy':'no-referrer','Set-Cookie':cookie('',0)}});}

// This callback never trusts an owner/account from the URL. The owner was bound by
// an authenticated MFA start request. A separate browser cookie prevents login CSRF.
async function callback(request,env,stripe,config,oauth){
 const url=new URL(request.url),state=url.searchParams.get('state')||'';
 const browser=request.headers.get('Cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith(cookieName+'='))?.slice(cookieName.length+1)||'';
 if(!/^[a-f0-9]{64}$/.test(state)||!/^[a-f0-9]{64}$/.test(browser))return redirect(config,'invalid');
 const digest=await hash(state),browserHash=await hash(browser);
 const row=await env.DB.prepare('SELECT * FROM novatek_merchant_oauth WHERE state_hash=? AND browser_hash=? AND mode=? AND used=0 AND expires>?').bind(digest,browserHash,config.mode,Date.now()).first();
 if(!row)return redirect(config,'expired');
 const claimed=await env.DB.prepare('UPDATE novatek_merchant_oauth SET used=1 WHERE state_hash=? AND used=0 AND expires>?').bind(digest,Date.now()).run();
 if(!claimed.meta.changes)return redirect(config,'expired');
 if(url.searchParams.has('error'))return redirect(config,'cancelled');
 const code=url.searchParams.get('code');if(!code||code.length>512)return redirect(config,'invalid');
 let stage='exchange';
 try{
  // Stripe warns that exchanging an OAuth code twice can revoke the connection.
  // No SDK retries and no callback replay, including on an uncertain response.
  const grant=await oauth.token({grant_type:'authorization_code',code,client_secret:config.oauthKey});
  stage='validate_grant';
  if(grant.livemode!==(config.mode==='live')||grant.scope!=='read_write'||!/^acct_[A-Za-z0-9]+$/.test(grant.stripe_user_id||'')||grant.stripe_user_id===env.STRIPE_ACCOUNT_ID)throw Error('Invalid merchant grant');
  stage='retrieve_account';
  const account=merchantSummary(await stripe.accounts.retrieve(grant.stripe_user_id));
  stage='save_review';
  await env.DB.prepare('UPDATE novatek_merchant_oauth SET account=?,business=?,expires=? WHERE state_hash=?').bind(account.id,account.business,Date.now()+15*60000,digest).run();
  return redirect(config,'review');
 }catch(error){
  // Never log the authorization code, tokens, state, raw provider response, or credentials.
  const safe=value=>typeof value==='string'&&/^[A-Za-z0-9_.-]{1,100}$/.test(value)?value:undefined;
  console.error('merchant_connect_failed',JSON.stringify({stage,type:safe(error?.type||error?.name),code:safe(error?.code||error?.raw?.error),status:Number.isInteger(error?.statusCode)?error.statusCode:undefined,request:safe(error?.requestId)}));
  return redirect(config,'failed')
 }
}

export async function merchantConnectEndpoint(request,env,dependencies={}){
 const url=new URL(request.url),path=url.pathname,config=connectConfig(env);
 if(!['/api/merchant-payments/status','/api/merchant-payments/start','/api/merchant-payments/callback','/api/merchant-payments/confirm'].includes(path))return reply({error:'Not found.'},404);
 if(!env.DB||env.AUTH_MODE!=='supabase')return reply({error:'Secure business accounts are required.'},503);
 if((path.endsWith('/callback')||path.endsWith('/status'))?request.method!=='GET':request.method!=='POST')return reply({error:'Method not allowed.'},405);
 if(path.endsWith('/callback')&&(!config.enabled||url.origin!==config.origin))return reply({error:'Stripe account connection is not enabled on this address.'},503);
 if(request.method==='POST'&&(request.headers.get('Origin')!==url.origin||url.origin!==config.origin))return reply({error:'Use the secure NovaTek workspace address to connect Stripe.'},403);
 try{
  await merchantSchema(env.DB);
  if(path.endsWith('/callback'))return callback(request,env,(dependencies.stripe||stripeClient(env)),config,oauthClient(env,dependencies));
  const user=await authenticatedUser(request,env);if(!user)return reply({error:'Sign in with your verified business-owner account.'},401);
  // A profile is owned by this authenticated identity; team/branch owner IDs and
  // account IDs supplied by a client are never accepted as authority.
  const profileRow=await env.DB.prepare('SELECT data FROM novatek_profiles WHERE user_id=?').bind(user.id).first();
  if(!profileRow)return reply({error:'Save your own business profile before connecting Stripe.'},403);
  const profile=JSON.parse(profileRow.data),row=await env.DB.prepare('SELECT * FROM novatek_merchant_connections WHERE owner=? AND mode=?').bind(user.id,config.mode||'').first();
  if(path.endsWith('/status')){
   const pending=await env.DB.prepare('SELECT state_hash,account,business FROM novatek_merchant_oauth WHERE owner=? AND mode=? AND used=1 AND account IS NOT NULL AND expires>? ORDER BY created DESC LIMIT 1').bind(user.id,config.mode||'',Date.now()).first();
   const result={configured:config.configured,enabled:config.enabled,mode:config.mode,business:profile.legalName||profile.business,email:user.email,mfa:authenticationAssurance(request)==='aal2',connected:!!row,paymentProcessingEnabled:false,pending:pending?{reviewId:pending.state_hash,id:pending.account,business:pending.business}:null};
   if(row){try{result.account=merchantSummary(await (dependencies.stripe||stripeClient(env)).accounts.retrieve(row.account));result.verified=true;await env.DB.prepare('UPDATE novatek_merchant_connections SET business=?,checked=?,status=? WHERE owner=?').bind(result.account.business,Date.now(),result.account.chargesEnabled?'ready':'restricted',user.id).run()}catch{result.verified=false;result.account={id:row.account,business:row.business};result.warning='Stripe access could not be verified. Reconnect or retry; payments remain unavailable.';}}
   return reply(result);
  }
  if(!config.enabled)return reply({error:'Stripe connection setup is not yet enabled.'},503);
  if(authenticationAssurance(request)!=='aal2')return reply({error:'Enable two-factor sign-in in Settings and verify your authenticator before connecting a payment account.',code:'mfa_required'},403);
  if(!request.headers.get('Content-Type')?.startsWith('application/json'))return reply({error:'Expected JSON.'},415);
  const raw=await request.text();if(raw.length>2048)return reply({error:'Request too large.'},413);
  let body;try{body=JSON.parse(raw)}catch{return reply({error:'Invalid request.'},400)}
  const stripe=dependencies.stripe||stripeClient(env);await platformReady(stripe,env);
  if(path.endsWith('/start')){
   if(body.reviewed!==true)return reply({error:'Review and confirm the business before continuing.'},400);
   if(row)return reply({error:'This business already has a Stripe connection. Contact support before changing its payment destination.'},409);
   const attempts=await env.DB.prepare('SELECT COUNT(*) AS n FROM novatek_merchant_oauth WHERE owner=? AND created>?').bind(user.id,Date.now()-15*60000).first();
   if(attempts.n>=3)return reply({error:'Too many connection attempts. Please retry in 15 minutes.'},429);
   await oauthCredentialReady({oauth:oauthClient(env,dependencies)},config.oauthKey);
   const state=token(),browser=token(),now=Date.now();
   await env.DB.prepare('DELETE FROM novatek_merchant_oauth WHERE created<?').bind(now-86400000).run();
   await env.DB.prepare('INSERT INTO novatek_merchant_oauth(state_hash,owner,browser_hash,mode,created,expires) VALUES(?,?,?,?,?,?)').bind(await hash(state),user.id,await hash(browser),config.mode,now,now+15*60000).run();
   const target=new URL('https://connect.stripe.com/oauth/authorize');
   for(const [k,v] of Object.entries({response_type:'code',client_id:env.STRIPE_CONNECT_CLIENT_ID,scope:'read_write',redirect_uri:config.redirect,state}))target.searchParams.set(k,v);
   return reply({url:target.href},200,{'Set-Cookie':cookie(browser)});
  }
  if(body.reviewed!==true||!/^[a-f0-9]{64}$/.test(body.reviewId||''))return reply({error:'Review the selected Stripe business first.'},400);
  const pending=await env.DB.prepare('SELECT * FROM novatek_merchant_oauth WHERE state_hash=? AND owner=? AND mode=? AND used=1 AND account IS NOT NULL AND expires>?').bind(body.reviewId,user.id,config.mode,Date.now()).first();
  if(!pending)return reply({error:'The account review expired or belongs to another business. Start again.'},409);
  const account=merchantSummary(await stripe.accounts.retrieve(pending.account));
  if(account.id===env.STRIPE_ACCOUNT_ID)return reply({error:'Choose the subscriber’s Stripe account, not NovaTek’s platform billing account.'},409);
  if(row&&row.account!==account.id)return reply({error:'A different Stripe account is already connected. Contact support.'},409);
  await env.DB.prepare('INSERT INTO novatek_merchant_connections(owner,account,mode,business,status,created,checked) VALUES(?,?,?,?,?,?,?) ON CONFLICT(owner) DO NOTHING').bind(user.id,account.id,config.mode,account.business,account.chargesEnabled?'ready':'restricted',Date.now(),Date.now()).run();
  const saved=await env.DB.prepare('SELECT account FROM novatek_merchant_connections WHERE owner=?').bind(user.id).first();
  if(saved?.account!==account.id)throw fail('A different account is already connected.');
  await env.DB.prepare('UPDATE novatek_merchant_oauth SET expires=0 WHERE owner=?').bind(user.id).run();
  return reply({connected:true,account,paymentProcessingEnabled:false});
 }catch(e){return reply({error:e.status?e.message:'Stripe connection could not be completed. Your payment destination was not changed. Please retry or contact support.'},e.status||503)}
}
