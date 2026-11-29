import StripeClient from 'stripe';
import sandboxCatalog from './stripe-sandbox-prices.json' with {type:'json'};
import {billingCatalog,billingDatabase,billingConfigurationReady,billingConnectionReady,billingCheckoutReady,privateBillingPrice,privateBillingOffer,billingObjectMatches,checkoutAttemptKey} from './billing-environment.js';
import {billingSchema,subscriptionStatus,withBillingLock,reconcileEvent} from './subscriptions.js';
import {authenticatedUser,accountEntitlement} from './auth.js';
import {rememberBillingContact,processBillingEmails} from './billing-email.js';
const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
export function checkoutParams(user,body,origin,catalog=sandboxCatalog){
  if(!body||!['starter','growth','business','team'].includes(body.plan)||!['month','year'].includes(body.interval)||!/^[-a-zA-Z0-9]{16,64}$/.test(body.requestId||''))throw new Error('Choose a valid plan and billing cycle.');
  const offer=privateBillingPrice(catalog,user);
  if(offer&&(body.plan!=='business'||body.interval!=='year'))throw Error('Your private offer is Business annual only.');
  const price=offer||catalog.prices.find(p=>p.lookupKey===`novatek_${body.plan}_${body.interval}_${catalog.priceVersion}`);
  if(!price)throw new Error('This price is unavailable.');
  return {mode:'subscription',managed_payments:{enabled:false},line_items:[{price:price.id,quantity:1}],client_reference_id:user.id,
    metadata:{novatek_user:user.id,application:'novatek_business_management'},
    subscription_data:{metadata:{novatek_user:user.id,application:'novatek_business_management'}},
    success_url:origin+'/?view=Billing&checkout=returned',cancel_url:origin+'/?view=Billing',
    integration_identifier:catalog.mode==='live'?'novatek_live_krxmphza':'novatek_sandbox_qmrxavnt'};
}
function client(env){
  const live=env.STRIPE_MODE==='live';if(!['sandbox','live'].includes(env.STRIPE_MODE)||!(live?/^rk_live_/:/^rk_test_/).test(env.STRIPE_RESTRICTED_KEY||'')||(live&&!billingConnectionReady(env)))throw new Error('Billing is not configured.');
  return new StripeClient(env.STRIPE_RESTRICTED_KEY,{apiVersion:'2026-08-26.dahlia',httpClient:StripeClient.createFetchHttpClient(),maxNetworkRetries:1,timeout:15000});
}
export async function verifyLiveCheckout(stripe,catalog,priceId){
  const account=await stripe.accounts.retrieve();
  if(account.id!==catalog.account||account.charges_enabled!==true)throw Error('Account not ready');
  const expected=[...catalog.prices,...(catalog.privatePrices||[])].find(p=>p.id===priceId);
  if(!expected)throw Error('Unknown price');
  const price=await stripe.prices.retrieve(priceId);
  if(price.id!==priceId||!billingObjectMatches(price,catalog)||!price.active||price.unit_amount!==expected.amount||price.currency!==expected.currency||price.recurring?.interval!==expected.interval||price.recurring?.interval_count!==1||price.recurring?.usage_type!=='licensed'||price.product!==expected.product)throw Error('Price mismatch');
}
export async function stripeEndpoint(request,env){
  const url=new URL(request.url),originalEnv=env;
  if(['/api/stripe/checkout','/api/stripe/status','/api/stripe/portal'].includes(url.pathname)&&env.AUTH_MODE!=='supabase')return reply({error:'Sign in to manage your subscription.'},401);
  let catalog;try{catalog=billingCatalog(env)}catch{return reply({error:'Billing is awaiting configuration.'},503)}
  env={...env,DB:billingDatabase(env.DB,env)};const live=catalog.mode==='live';
  if(!['GET','POST'].includes(request.method))return reply({error:'Method not allowed.'},405);
  if(!env.DB)return reply({error:'Billing storage is unavailable.'},503);
  if(url.pathname==='/api/stripe/webhook'){
    if(request.method!=='POST')return reply({error:'Method not allowed.'},405);
    if(!env.STRIPE_WEBHOOK_SECRET)return reply({error:'Webhook verification is not configured.'},503);
    let stripe,event;
    try{stripe=client(env);const raw=await request.text();if(raw.length>256000)return reply({error:'Event too large.'},413);event=await stripe.webhooks.constructEventAsync(raw,request.headers.get('stripe-signature'),env.STRIPE_WEBHOOK_SECRET,300,StripeClient.createSubtleCryptoProvider());}catch{return reply({error:'Unverified event.'},400)}
    if(!billingObjectMatches(event,catalog)||event.account&&event.account!==catalog.account)return reply({error:'Billing event environment mismatch.'},400);
    if(!live)await env.DB.prepare('CREATE TABLE IF NOT EXISTS novatek_stripe_events (id TEXT PRIMARY KEY,type TEXT NOT NULL,created INTEGER NOT NULL,object_id TEXT NOT NULL)').run();
    if(await env.DB.prepare('SELECT id FROM novatek_stripe_events WHERE id=?').bind(event.id).first())return reply({received:true,duplicate:true});
    try{await reconcileEvent(env.DB,stripe,event,catalog)}catch{return reply({error:'Reconciliation pending. Retry this event.'},503)}
    await env.DB.prepare('INSERT OR IGNORE INTO novatek_stripe_events (id,type,created,object_id) VALUES (?,?,?,?)').bind(event.id,event.type,event.created,event.data.object.id).run();
    try{await processBillingEmails(originalEnv)}catch{console.error('Billing emails pending; the scheduler will check again.');}
    return reply({received:true});
  }
  if(!['/api/stripe/checkout','/api/stripe/status','/api/stripe/portal'].includes(url.pathname))return reply({error:'Not found.'},404);
  if(env.AUTH_MODE!=='supabase')return reply({error:'Sign in to manage your subscription.'},401);
  if(request.method!=='GET'&&request.headers.get('Origin')!==url.origin)return reply({error:'Invalid origin.'},403);
  const user=await authenticatedUser(request,env);if(!user)return reply({error:'Sign in and verify your email.'},401);
  await rememberBillingContact(env,user);
  if(url.pathname==='/api/stripe/status'&&request.method==='GET'){
    const owner=accountEntitlement(user,env);return reply({owner:owner.unlimited,subscription:await subscriptionStatus(env.DB,user.id),pricingUpdatePending:!!catalog.pricingUpdatePending,mode:catalog.mode,checkoutReady:billingCheckoutReady(env,user),privateOffer:privateBillingOffer(env,user),invited:live||(env.BILLING_TEST_USER_IDS||'').split(',').includes(user.id)});
  }
  if(request.method!=='POST')return reply({error:'Method not allowed.'},405);
  if(accountEntitlement(user,env).unlimited)return reply({error:'Your owner account is free. Use an invited test customer for billing tests.'},403);
  if(!live&&!(env.BILLING_TEST_USER_IDS||'').split(',').includes(user.id))return reply({error:'Billing tests are invitation-only.'},403);
  let stripe;try{stripe=client(env)}catch{return reply({error:'Checkout needs its verified server connection.'},503)}
  if(!env.STRIPE_WEBHOOK_SECRET)return reply({error:'Payment event verification must be connected first.'},503);
  if(!env.STRIPE_PORTAL_CONFIGURATION)return reply({error:'Subscription management must be connected before checkout.'},503);
  if(request.headers.get('Content-Type')?.split(';')[0]!=='application/json')return reply({error:'Expected JSON.'},415);
  const raw=await request.text();if(raw.length>1024)return reply({error:'Request too large.'},413);
  await billingSchema(env.DB);
  if(url.pathname==='/api/stripe/portal'){
    if(!env.STRIPE_PORTAL_CONFIGURATION)return reply({error:'Subscription management is awaiting configuration.'},503);
    const row=await env.DB.prepare('SELECT customer_id FROM novatek_subscriptions WHERE user_id=?').bind(user.id).first();
    if(!row?.customer_id)return reply({error:'No billing account exists yet.'},404);
    try{const portal=await stripe.billingPortal.sessions.create({customer:row.customer_id,configuration:env.STRIPE_PORTAL_CONFIGURATION,return_url:url.origin+'/?view=Billing'});return reply({url:portal.url})}catch{return reply({error:'Subscription management is temporarily unavailable.'},503)}
  }
  if(catalog.pricingUpdatePending)return reply({error:'New subscription checkout is paused while updated Stripe prices are connected.'},503);
  if(!billingCheckoutReady(env,user))return reply({error:'New subscriptions are temporarily paused. Existing subscriptions can still be managed.'},503);
  let body,params;try{body=JSON.parse(raw);params=checkoutParams(user,body,url.origin,catalog)}catch{return reply({error:'Choose a valid plan and billing cycle.'},400)}
  const checkoutVersion=privateBillingPrice(catalog,user)?catalog.priceVersion+':private-business-annual-v1':catalog.priceVersion;
  try{
    if(live)await verifyLiveCheckout(stripe,catalog,params.line_items[0].price);
    return await withBillingLock(env.DB,user.id,async()=>{
    let row=await env.DB.prepare('SELECT customer_id,subscription_id,status FROM novatek_subscriptions WHERE user_id=?').bind(user.id).first();
    if(row.subscription_id&&!['canceled','incomplete_expired'].includes(row.status))return reply({error:'Manage your existing subscription instead of creating another.'},409);
    const old=await env.DB.prepare('SELECT * FROM novatek_checkout_sessions WHERE user_id=?').bind(user.id).first();
    if(old&&old.expires>Date.now()){
      if(!old.request_id.startsWith(checkoutVersion+':'))return reply({error:'An older-price checkout is still open. Let it expire before starting checkout at the updated price.'},409);
      if(old.plan!==body.plan||old.cycle!==body.interval)return reply({error:'A checkout is already open. Complete it or wait for it to expire before choosing another plan.'},409);
      body.requestId=old.request_id;
      if(old.url)return reply({url:old.url,mode:catalog.mode,reused:true});
    }else{
      if(!live)await env.DB.prepare('CREATE TABLE IF NOT EXISTS novatek_checkout_attempts (user_id TEXT PRIMARY KEY,count INTEGER NOT NULL DEFAULT 0)').run();
      const attemptKey=checkoutAttemptKey(user.id,catalog.mode);
      await env.DB.prepare('INSERT OR IGNORE INTO novatek_checkout_attempts (user_id) VALUES (?)').bind(attemptKey).run();
      const reserved=await env.DB.prepare('UPDATE novatek_checkout_attempts SET count=count+1 WHERE user_id=? AND count<3').bind(attemptKey).run();
      if(!reserved.meta.changes)return reply({error:live?'Today’s checkout attempt limit was reached. Try tomorrow or contact support.':'Checkout attempt limit reached. Contact support.'},429);
      body.requestId=checkoutVersion+':'+crypto.randomUUID();
      await env.DB.prepare('INSERT INTO novatek_checkout_sessions (user_id,request_id,plan,cycle,expires) VALUES (?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET request_id=excluded.request_id,plan=excluded.plan,cycle=excluded.cycle,url=NULL,expires=excluded.expires').bind(user.id,body.requestId,body.plan,body.interval,Date.now()+86400000).run();
    }
    if(!row.customer_id){const c=await stripe.customers.create({email:user.email},{idempotencyKey:'novatek-customer:'+catalog.mode+':'+user.id});if(!billingObjectMatches(c,catalog))throw Error('Customer environment mismatch.');await env.DB.prepare('UPDATE novatek_subscriptions SET customer_id=? WHERE user_id=?').bind(c.id,user.id).run();row.customer_id=c.id}
    params.customer=row.customer_id;
    const session=await stripe.checkout.sessions.create(params,{idempotencyKey:'novatek:'+catalog.mode+':'+user.id+':'+body.requestId});
    if(!billingObjectMatches(session,catalog)||!session.url?.startsWith('https://checkout.stripe.com/'))throw Error('Invalid checkout response.');
    await env.DB.prepare('UPDATE novatek_checkout_sessions SET url=?,expires=? WHERE user_id=?').bind(session.url,session.expires_at*1000,user.id).run();
    return reply({url:session.url,mode:catalog.mode});
  })}catch{return reply({error:'Checkout is pending or unavailable. Retry to resume the same checkout. No access has been activated.'},503)}
}
