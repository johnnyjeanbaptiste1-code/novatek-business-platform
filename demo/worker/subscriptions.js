import catalog from './stripe-sandbox-prices.json' with {type:'json'};
import {billingDatabase,billingObjectMatches} from './billing-environment.js';
export const environmentSubscription=(env,userId)=>subscriptionStatus(billingDatabase(env.DB,env),userId);
export async function billingSchema(db){
 if(db.productionBilling)return; // Production tables are created by versioned migrations.
 await db.prepare("CREATE TABLE IF NOT EXISTS novatek_billing_notifications(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,kind TEXT NOT NULL,detail TEXT NOT NULL,created TEXT NOT NULL)").run();
 await db.prepare("CREATE TABLE IF NOT EXISTS novatek_subscriptions (user_id TEXT PRIMARY KEY,customer_id TEXT UNIQUE,subscription_id TEXT UNIQUE,status TEXT NOT NULL DEFAULT 'none',plan TEXT,cycle TEXT,period_end INTEGER DEFAULT 0,cancel_at_end INTEGER DEFAULT 0,updated INTEGER DEFAULT 0,lock_token TEXT,lock_until INTEGER DEFAULT 0)").run();
 await db.prepare('CREATE TABLE IF NOT EXISTS novatek_checkout_sessions (user_id TEXT PRIMARY KEY,request_id TEXT NOT NULL,plan TEXT NOT NULL,cycle TEXT NOT NULL,url TEXT,expires INTEGER NOT NULL)').run();
}
export async function subscriptionStatus(db,userId,now=Date.now()){
 await billingSchema(db);const row=await db.prepare('SELECT status,plan,cycle,period_end,cancel_at_end,customer_id FROM novatek_subscriptions WHERE user_id=?').bind(userId).first();
 if(!row)return {status:'none',active:false,plan:null,seats:0};
 return {status:row.status,active:row.status==='active'&&row.period_end*1000>now,plan:row.plan,interval:row.cycle,periodEnd:row.period_end?new Date(row.period_end*1000).toISOString():null,cancelAtPeriodEnd:!!row.cancel_at_end,seats:({starter:1,growth:3,business:5,team:10})[row.plan]||0,canManage:!!row.customer_id};
}
export async function withBillingLock(db,userId,fn){
 await billingSchema(db);await db.prepare('INSERT OR IGNORE INTO novatek_subscriptions (user_id) VALUES (?)').bind(userId).run();
 const token=crypto.randomUUID(),now=Date.now();
 const acquired=await db.prepare('UPDATE novatek_subscriptions SET lock_token=?,lock_until=? WHERE user_id=? AND lock_until<?').bind(token,now+120000,userId,now).run();
 if(!acquired.meta.changes)throw Error('Billing is updating. Please retry shortly.');
 try{return await fn()}finally{await db.prepare('UPDATE novatek_subscriptions SET lock_token=NULL,lock_until=0 WHERE user_id=? AND lock_token=?').bind(userId,token).run()}
}
export function subscriptionSnapshot(sub,prices=catalog,userId=null){
 const items=sub.items?.data||[];const price=items.length===1&&items[0].quantity===1?[...prices.prices,...(prices.legacyPrices||[]),...(prices.privatePrices||[]).filter(p=>userId&&p.allowedUserId===userId)].find(p=>p.id===items[0].price?.id):null;
 return {status:price?sub.status:'unsupported',plan:price?.lookupKey.split('_')[1]||null,cycle:price?.interval||null,end:items[0]?.current_period_end||sub.current_period_end||0,cancel:!!sub.cancel_at_period_end||(sub.status!=='canceled'&&Number(sub.cancel_at)>0)};
}
export async function reconcileSubscription(db,stripe,subscriptionId,prices=catalog){
 await billingSchema(db);
 const incoming=await stripe.subscriptions.retrieve(subscriptionId);
 if(!billingObjectMatches(incoming,prices))throw Error('Subscription environment mismatch.');
 const customer=typeof incoming.customer==='string'?incoming.customer:incoming.customer?.id;
 const owner=await db.prepare('SELECT user_id FROM novatek_subscriptions WHERE customer_id=?').bind(customer||'').first();
 if(!owner)return {ignored:true};
 if(prices.mode==='live'&&(incoming.metadata?.application!=='novatek_business_management'||incoming.metadata?.novatek_user!==owner.user_id))return {ignored:true};
 return withBillingLock(db,owner.user_id,async()=>{
  const row=await db.prepare('SELECT subscription_id FROM novatek_subscriptions WHERE user_id=?').bind(owner.user_id).first();
  // Re-read current provider state under the lock; webhook order is not authoritative.
  let sub=await stripe.subscriptions.retrieve(row.subscription_id||subscriptionId);
  if(!billingObjectMatches(sub,prices))throw Error('Subscription environment mismatch.');
  if(row.subscription_id&&row.subscription_id!==subscriptionId){
   if(!['canceled','incomplete_expired'].includes(sub.status))return {ignored:true};
   sub=await stripe.subscriptions.retrieve(subscriptionId);
  }
  if(!billingObjectMatches(sub,prices)||(typeof sub.customer==='string'?sub.customer:sub.customer?.id)!==customer)throw Error('Subscription ownership mismatch.');
  if(prices.mode==='live'&&(sub.metadata?.application!=='novatek_business_management'||sub.metadata?.novatek_user!==owner.user_id))throw Error('Subscription application mismatch.');
  const before=await db.prepare('SELECT status,plan,cycle,period_end,cancel_at_end,updated FROM novatek_subscriptions WHERE user_id=?').bind(owner.user_id).first();const s=subscriptionSnapshot(sub,prices,owner.user_id);
  await db.prepare('UPDATE novatek_subscriptions SET subscription_id=?,status=?,plan=?,cycle=?,period_end=?,cancel_at_end=?,updated=? WHERE user_id=?').bind(sub.id,s.status,s.plan,s.cycle,s.end,s.cancel?1:0,Date.now(),owner.user_id).run();
  if(!before||before.status!==s.status||before.plan!==s.plan||before.cycle!==s.cycle||before.period_end!==s.end||!!before.cancel_at_end!==s.cancel){const kind=s.cancel?'Subscription cancellation scheduled':s.status==='active'?'Subscription active / renewed':s.status==='past_due'?'Subscription payment overdue':s.status==='canceled'?'Subscription canceled':'Subscription updated';const id=[sub.id,s.status,s.plan,s.cycle,s.end,s.cancel, before?.status,before?.period_end,before?.cancel_at_end,before?.updated].join(':');await db.prepare('INSERT OR IGNORE INTO novatek_billing_notifications(id,user_id,kind,detail,created) VALUES (?,?,?,?,?)').bind(id,owner.user_id,kind,JSON.stringify({plan:s.plan,cycle:s.cycle,status:s.status,periodEnd:s.end,cancelAtPeriodEnd:s.cancel,sandbox:prices.mode!=='live'}),new Date().toISOString()).run()}
  return {reconciled:true};
 });
}
export async function reconcileEvent(db,stripe,event,prices=catalog){
 const obj=event.data.object;let id;
 if(event.type.startsWith('customer.subscription.'))id=obj.id;
 else if(['invoice.paid','invoice.payment_failed','invoice.payment_action_required','invoice.finalization_failed'].includes(event.type))id=obj.parent?.subscription_details?.subscription||obj.subscription;
 else if(['checkout.session.completed','checkout.session.async_payment_succeeded','checkout.session.async_payment_failed'].includes(event.type))id=obj.subscription;
 if(typeof id==='object')id=id?.id;
 return id?reconcileSubscription(db,stripe,id,prices):{ignored:true};
}
