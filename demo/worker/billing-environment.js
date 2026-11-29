import sandbox from './stripe-sandbox-prices.json' with {type:'json'};
import live from './stripe-live-prices.json' with {type:'json'};

export function billingCatalog(env){
 if(env.STRIPE_MODE==='live')return live;
 if(env.STRIPE_MODE==='sandbox')return sandbox;
 throw Error('Billing mode is not configured.');
}
// Existing sandbox records remain intact. A mode change must never turn a
// sandbox customer, checkout, subscription or event into a production record.
const tables=['novatek_subscriptions','novatek_checkout_sessions','novatek_checkout_attempts','novatek_stripe_events','novatek_billing_notifications','novatek_billing_contacts','novatek_billing_email_links'];
export function billingDatabase(db,env){
 if(!db||env.STRIPE_MODE!=='live'||db.productionBilling)return db;
 return {productionBilling:true,prepare(sql){
  return db.prepare(sql.replace(/\bnovatek_[a-z_]+\b/g,name=>tables.includes(name)?name+'_live':name));
 }};
}
export function billingConnectionReady(env){
 try{const c=billingCatalog(env),liveMode=c.mode==='live';return !c.pricingUpdatePending&&c.prices.length===8&&
  (liveMode?/^rk_live_/:/^rk_test_/).test(env.STRIPE_RESTRICTED_KEY||'')&&
  !!env.STRIPE_WEBHOOK_SECRET&&!!env.STRIPE_PORTAL_CONFIGURATION&&
  (!liveMode||env.STRIPE_ACCOUNT_ID===c.account);
 }catch{return false}
}
export function privateBillingPrice(catalog,user){return catalog.mode==='live'&&user?.id?(catalog.privatePrices||[]).find(p=>p.allowedUserId===user.id):null;}
export function privateBillingOffer(env,user){const p=privateBillingPrice(billingCatalog(env),user);return p?{label:p.label,plan:'business',interval:'year',amount:p.amount,currency:p.currency,seats:5}:null;}
export function billingCheckoutReady(env,user){return billingConfigurationReady(env)||(env.PRIVATE_BILLING_ENABLED==='true'&&billingConnectionReady(env)&&!!privateBillingPrice(billingCatalog(env),user));}
export function billingConfigurationReady(env){return billingConnectionReady(env)&&(env.STRIPE_MODE!=='live'||env.LIVE_BILLING_ENABLED==='true');}
export function checkoutAttemptKey(userId,mode,now=Date.now()){return mode==='live'?userId+':'+new Date(now).toISOString().slice(0,10):userId;}
export function billingObjectMatches(object,catalog){return object?.livemode===(catalog.mode==='live');}
