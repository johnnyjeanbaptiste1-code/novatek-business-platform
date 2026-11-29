import Stripe from 'stripe';
import {authenticatedUser, authenticationAssurance, accountEntitlement} from './auth.js';
import {environmentSubscription} from './subscriptions.js';
import {connectConfig, merchantSchema} from './merchant-connect.js';
import {documentTotal, remainingBalance} from './customer-workflows.js';
import {adjustmentEvents,identifyAdjustment,reconcileAdjustment} from './merchant-adjustments.js';

const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
const fail=(message,status=409)=>Object.assign(Error(message),{status});
const activeStates=['reserved','open','processing','review'];
const eligible=d=>d&&!d.deletedAt&&!['paid','void','voided','cancelled','canceled'].includes(String(d.status).toLowerCase());
const digest=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value)))),b=>b.toString(16).padStart(2,'0')).join('');
const financialVersion=(d,data)=>[d?.id,d?.contact,d?.clientContact,d?.lines,d?.tax,d?.discount,d?.status,d?.deletedAt,data.businessProfile?.currency,(data.payments||[]).filter(p=>p.invoice===d?.id)];

export async function merchantInvoiceSchema(db){
 await merchantSchema(db);
 await db.prepare(`CREATE TABLE IF NOT EXISTS novatek_merchant_checkouts(id TEXT PRIMARY KEY,owner TEXT NOT NULL,invoice TEXT NOT NULL,account TEXT NOT NULL,mode TEXT NOT NULL,amount INTEGER NOT NULL,currency TEXT NOT NULL,version TEXT NOT NULL,status TEXT NOT NULL,session TEXT UNIQUE,url TEXT,expires INTEGER NOT NULL,created INTEGER NOT NULL,payment_intent TEXT,payment_json TEXT,review_reason TEXT)`).run();
 await db.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS novatek_merchant_active_invoice ON novatek_merchant_checkouts(owner,invoice,mode) WHERE status IN ('reserved','open','processing','review')`).run();
 await db.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS novatek_merchant_unique_payment ON novatek_merchant_checkouts(account,mode,payment_intent) WHERE payment_intent IS NOT NULL`).run();
 await db.prepare('CREATE TABLE IF NOT EXISTS novatek_merchant_locks(owner TEXT PRIMARY KEY,token TEXT NOT NULL,expires INTEGER NOT NULL)').run();
}
export function merchantCollectionEnabled(env,owner){
 const c=connectConfig(env);
 return c.enabled&&env.MERCHANT_COLLECTION_ENABLED==='true'&&!!env.STRIPE_CONNECT_WEBHOOK_SECRET&&
 String(env.MERCHANT_COLLECTION_USER_IDS||'').split(',').map(x=>x.trim()).includes(owner)&&
 (c.mode==='live'?/^rk_live_/:/^rk_test_/).test(env.STRIPE_MERCHANT_KEY||'');
}
function client(env){
 const key=env.STRIPE_MERCHANT_KEY,c=connectConfig(env);
 if(!(c.mode==='live'?/^rk_live_/:/^rk_test_/).test(key||''))throw fail('Invoice collection needs its restricted payment credential.',503);
 // Never use the broader OAuth credential to collect money.
 return new Stripe(key,{apiVersion:'2026-08-26.dahlia',httpClient:Stripe.createFetchHttpClient(),maxNetworkRetries:0,timeout:15000});
}
async function locked(db,owner,fn){
 const token=crypto.randomUUID(),now=Date.now();
 const r=await db.prepare('INSERT INTO novatek_merchant_locks VALUES(?,?,?) ON CONFLICT(owner) DO UPDATE SET token=excluded.token,expires=excluded.expires WHERE novatek_merchant_locks.expires<=?').bind(owner,token,now+120000,now).run();
 if(r.meta.changes!==1)throw fail('Customer payments are updating. Please retry shortly.');
 try{return await fn()}finally{await db.prepare('DELETE FROM novatek_merchant_locks WHERE owner=? AND token=?').bind(owner,token).run()}
}
async function readWorkspace(db,owner){
 const row=await db.prepare('SELECT data,revision FROM novatek_workspace WHERE id=?').bind('user:'+owner).first();
 if(!row)throw fail('Save and synchronize this business workspace first.');
 return {...row,data:JSON.parse(row.data)};
}
// Stripe-confirmed records are projected from the server ledger. Offline edits
// cannot remove, modify, or forge those records when synchronization resumes.
export async function projectMerchantPayments(db,owner,data){
 const exists=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='novatek_merchant_checkouts'").first();
 if(!exists)return data;
 const rows=(await db.prepare('SELECT payment_json FROM novatek_merchant_checkouts WHERE owner=? AND payment_json IS NOT NULL').bind(owner).all()).results||[];
 const result=structuredClone(data);
 result.payments=(result.payments||[]).filter(p=>p.source!=='stripe-verified'&&!String(p.id).startsWith('STRIPE-'));
 for(const row of rows)result.payments.push(JSON.parse(row.payment_json));
 return result;
}
export async function guardMerchantInvoiceEdits(db,owner,before,after){
 const exists=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='novatek_merchant_checkouts'").first();
 if(!exists)return;
 const rows=(await db.prepare("SELECT invoice,status FROM novatek_merchant_checkouts WHERE owner=? AND (status IN ('reserved','open','processing','review') OR review_reason IS NOT NULL)").bind(owner).all()).results||[];
 for(const row of rows){
  const old=(before.invoices||[]).find(i=>i.id===row.invoice),next=(after.invoices||[]).find(i=>i.id===row.invoice);
  if(JSON.stringify(financialVersion(old,before))!==JSON.stringify(financialVersion(next,after)))throw fail('An invoice has an active or unsettled Stripe checkout. Cancel its payment link or wait for confirmation before changing its amount, customer, status or payments.');
 }
}
function paymentDate(data,now){
 try{const p=new Intl.DateTimeFormat('en-US',{timeZone:data.businessProfile?.timeZone||'UTC',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(now));const get=t=>p.find(x=>x.type===t).value;return `${get('year')}-${get('month')}-${get('day')}`}catch{return new Date(now).toISOString().slice(0,10)}
}
function assertSession(s,row){
 if(s.id!==row.session||s.mode!=='payment'||s.livemode!==(row.mode==='live')||s.currency!==row.currency||s.amount_total!==row.amount||s.metadata?.novatek_checkout!==row.id||s.metadata?.application!=='novatek_merchant_invoice')throw fail('Stripe payment details do not match the saved invoice checkout.',503);
}
async function syncPayments(db,owner){
 for(let n=0;n<4;n++){
  const snapshot=await readWorkspace(db,owner),projected=await projectMerchantPayments(db,owner,snapshot.data);
  if(JSON.stringify(projected)===JSON.stringify(snapshot.data))return;
  const r=await db.prepare('UPDATE novatek_workspace SET data=?,revision=revision+1,updated_at=? WHERE id=? AND revision=?').bind(JSON.stringify(projected),new Date().toISOString(),'user:'+owner,snapshot.revision).run();
  if(r.meta.changes===1)return;
 }
 throw fail('Payment is confirmed; workspace reconciliation must retry.',503);
}
export async function reconcileMerchantSession(db,stripe,row,eventType=''){
 const s=await stripe.checkout.sessions.retrieve(row.session,{}, {stripeAccount:row.account});
 assertSession(s,row);
 if(s.payment_status==='paid'){
  const pi=typeof s.payment_intent==='string'?s.payment_intent:s.payment_intent?.id;
  if(!/^pi_[A-Za-z0-9]+$/.test(pi||''))throw fail('Stripe payment confirmation is incomplete.',503);
  const {data}=await readWorkspace(db,row.owner),invoice=(data.invoices||[]).find(i=>i.id===row.invoice),contact=(data.contacts||[]).find(c=>c.id===invoice?.contact&&!c.deletedAt)||invoice?.clientContact||{};
  const existing=row.payment_json?JSON.parse(row.payment_json):null;
  const payment=existing||{id:`STRIPE-${row.mode}-${row.account}-${pi}`,invoice:row.invoice,amount:row.amount/100,date:paymentDate(data,Date.now()),method:'Card',status:'Recorded',source:'stripe-verified',stripeAccount:row.account,stripePaymentIntent:pi,recipientName:String(contact.name||''),recipientEmail:String(contact.email||''),recipientPhone:String(contact.phone||'')};
  const changed=!existing&&(!invoice||await digest(financialVersion(invoice,data))!==row.version);
  await db.prepare("UPDATE novatek_merchant_checkouts SET status='paid',payment_intent=?,payment_json=?,review_reason=? WHERE id=?").bind(pi,JSON.stringify(payment),changed?'Invoice changed during collection; review the confirmed payment.':row.review_reason||null,row.id).run();
  let saved=false;
  for(let n=0;n<4;n++){
   const snapshot=await readWorkspace(db,row.owner),projected=await projectMerchantPayments(db,row.owner,snapshot.data);
   if(JSON.stringify(projected)===JSON.stringify(snapshot.data)){saved=true;break}
   const result=await db.prepare('UPDATE novatek_workspace SET data=?,revision=revision+1,updated_at=? WHERE id=? AND revision=?').bind(JSON.stringify(projected),new Date().toISOString(),'user:'+row.owner,snapshot.revision).run();
   if(result.meta.changes===1){saved=true;break}
  }
  if(!saved)throw fail('Payment is confirmed; workspace reconciliation must retry.',503);
  return {status:'paid',payment};
 }
 // Once confirmed, a late unpaid event must never remove the payment.
 if(row.payment_json)return {status:'paid',payment:JSON.parse(row.payment_json)};
 let status=s.status==='expired'?'expired':s.status==='complete'?'processing':'open';
 if(eventType==='checkout.session.async_payment_failed'&&s.payment_intent){
  const pi=await stripe.paymentIntents.retrieve(typeof s.payment_intent==='string'?s.payment_intent:s.payment_intent.id,{}, {stripeAccount:row.account});
  if(['requires_payment_method','canceled'].includes(pi.status))status='failed';
 }
 await db.prepare('UPDATE novatek_merchant_checkouts SET status=? WHERE id=?').bind(status,row.id).run();
 return {status};
}
export async function merchantInvoiceWebhook(request,env,dependencies={}){
 if(request.method!=='POST')return reply({error:'Method not allowed.'},405);
 if(!env.DB||!env.STRIPE_CONNECT_WEBHOOK_SECRET)return reply({error:'Payment event verification is unavailable.'},503);
 let event;
 try{const stripe=dependencies.stripe||client(env);const raw=await request.text();if(raw.length>256000)return reply({error:'Request too large.'},413);event=await stripe.webhooks.constructEventAsync(raw,request.headers.get('stripe-signature'),env.STRIPE_CONNECT_WEBHOOK_SECRET)}catch{return reply({error:'Invalid payment event signature.'},400)}
 try{
  await merchantInvoiceSchema(env.DB);
  if(!['checkout.session.completed','checkout.session.async_payment_succeeded','checkout.session.async_payment_failed','checkout.session.expired'].includes(event.type)&&!adjustmentEvents.has(event.type))return reply({ignored:true});
  const mode=event.livemode?'live':'sandbox';
  if(mode!==connectConfig(env).mode||!/^acct_[A-Za-z0-9]+$/.test(event.account||'')||event.account===env.STRIPE_ACCOUNT_ID)return reply({ignored:true});
  if(adjustmentEvents.has(event.type)){
   const stripe=dependencies.stripe||client(env),verified=await identifyAdjustment(stripe,event);
   let row=await env.DB.prepare('SELECT * FROM novatek_merchant_checkouts WHERE payment_intent=? AND account=? AND mode=?').bind(verified.paymentIntent,event.account,mode).first();
   if(!row){
    // An adjustment can arrive before the Checkout completion event.
    const pi=await stripe.paymentIntents.retrieve(verified.paymentIntent,{}, {stripeAccount:event.account});
    if(pi.id!==verified.paymentIntent||pi.livemode!==event.livemode)throw Error('Invalid payment identity');
    if(pi.metadata?.application!=='novatek_merchant_invoice')return reply({ignored:true});
    row=await env.DB.prepare('SELECT * FROM novatek_merchant_checkouts WHERE id=? AND account=? AND mode=?').bind(pi.metadata.novatek_checkout||'',event.account,mode).first();
   }
   if(!row)return reply({ignored:true});
   await locked(env.DB,row.owner,async()=>{
    row=await env.DB.prepare('SELECT * FROM novatek_merchant_checkouts WHERE id=?').bind(row.id).first();
    if(!row.payment_json){await reconcileMerchantSession(env.DB,stripe,row);row=await env.DB.prepare('SELECT * FROM novatek_merchant_checkouts WHERE id=?').bind(row.id).first()}
    // Read again inside the owner lock, so late events cannot restore stale state.
    await reconcileAdjustment(env.DB,stripe,row,event,await identifyAdjustment(stripe,event));
    await syncPayments(env.DB,row.owner);
   });
   return reply({received:true,status:'review'});
  }
  const row=await env.DB.prepare('SELECT * FROM novatek_merchant_checkouts WHERE session=? AND account=? AND mode=?').bind(event.data?.object?.id||'',event.account,mode).first();
  if(!row)return reply({ignored:true});
  // Continue reconciling already-issued links even if new collection is paused.
  const stripe=dependencies.stripe||client(env);
  const result=await locked(env.DB,row.owner,async()=>reconcileMerchantSession(env.DB,stripe,await env.DB.prepare('SELECT * FROM novatek_merchant_checkouts WHERE id=?').bind(row.id).first(),event.type));
  return reply({received:true,status:result.status});
 }catch{return reply({error:'Payment confirmation needs retry. No unverified payment was recorded.'},503)}
}
export async function merchantInvoiceEndpoint(request,env,dependencies={}){
 const url=new URL(request.url),path=url.pathname;
 if(path==='/api/merchant-invoices/webhook')return merchantInvoiceWebhook(request,env,dependencies);
 if(!['/api/merchant-invoices/checkout','/api/merchant-invoices/cancel'].includes(path))return reply({error:'Not found.'},404);
 if(request.method!=='POST')return reply({error:'Method not allowed.'},405);
 if(request.headers.get('Origin')!==url.origin||url.origin!==connectConfig(env).origin)return reply({error:'Use the secure NovaTek business workspace.'},403);
 const user=await authenticatedUser(request,env);if(!user)return reply({error:'Sign in with your verified business account.'},401);
 if(authenticationAssurance(request)!=='aal2')return reply({error:'Verify your authenticator before preparing customer payment links.'},403);
 if(!env.DB)return reply({error:'Payment storage unavailable.'},503);
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))return reply({error:'Expected JSON.'},415);
 let body;try{const raw=await request.text();if(raw.length>1024)return reply({error:'Request too large.'},413);body=JSON.parse(raw)}catch{return reply({error:'Invalid request.'},400)}
 if(typeof body?.invoice!=='string'||body.invoice.length>150||body.reviewed!==true)return reply({error:'Select and review the saved invoice.'},400);
 try{
  await merchantInvoiceSchema(env.DB);
  if(path.endsWith('/checkout')&&!merchantCollectionEnabled(env,user.id))return reply({error:'Automatic invoice collection is awaiting activation and a verified payment test. Existing manual links remain separate.'},503);
  if(path.endsWith('/checkout')&&!accountEntitlement(user,env).unlimited&&!(await environmentSubscription(env,user.id)).active)return reply({error:'An active business subscription is required.'},403);
  const stripe=dependencies.stripe||client(env),c=connectConfig(env),db=env.DB;
  return await locked(db,user.id,async()=>{
   const connection=await db.prepare('SELECT * FROM novatek_merchant_connections WHERE owner=? AND mode=?').bind(user.id,c.mode).first();
   if(!connection||connection.account===env.STRIPE_ACCOUNT_ID)throw fail('Connect this business’s own Stripe account first.');
   let row=await db.prepare("SELECT * FROM novatek_merchant_checkouts WHERE owner=? AND invoice=? AND mode=? AND status IN ('reserved','open','processing','review') ORDER BY created DESC LIMIT 1").bind(user.id,body.invoice,c.mode).first();
   if(row?.session){
    const check=await reconcileMerchantSession(db,stripe,row);
    if(path.endsWith('/cancel')){
     if(check.status==='open'){await stripe.checkout.sessions.expire(row.session,{}, {stripeAccount:row.account});await reconcileMerchantSession(db,stripe,row);return reply({status:'expired'})}
     if(check.status==='processing')throw fail('Payment is processing. Wait for Stripe confirmation; do not collect it again.');
     return reply({status:check.status});
    }
    if(check.status==='open')return reply({url:row.url,expires:row.expires,status:'open',reused:true});
    if(check.status==='processing')throw fail('Payment is processing. Wait for confirmation before preparing another link.');
    if(check.status==='paid')return reply({status:'paid'});
    row=null;
   }
   if(path.endsWith('/cancel'))throw fail(row?'The previous checkout response is uncertain. Recover it with Prepare payment link before cancelling.':'No active payment link was found.');
   const hold=await db.prepare('SELECT id FROM novatek_merchant_checkouts WHERE owner=? AND invoice=? AND mode=? AND review_reason IS NOT NULL LIMIT 1').bind(user.id,body.invoice,c.mode).first();
   if(hold)throw fail('This invoice has a Stripe adjustment or payment needing review. Review the original payment in Stripe before any further collection.');
   const raw=await readWorkspace(db,user.id),data=await projectMerchantPayments(db,user.id,raw.data),invoice=(data.invoices||[]).find(i=>i.id===body.invoice);
   if(!eligible(invoice))throw fail('Choose an unpaid, active invoice.');
   if(String(data.businessProfile?.currency||'USD').toUpperCase()!=='USD')throw fail('Automatic invoice collection currently supports USD only.');
   const amount=remainingBalance(invoice,data);if(!Number.isSafeInteger(amount)||amount<50||amount>99999999||documentTotal(invoice)<amount)throw fail('Review the invoice balance. Supported amounts are $0.50–$999,999.99.');
   const version=await digest(financialVersion(invoice,data));
   if(row&&row.version!==version)throw fail('The uncertain checkout no longer matches this invoice. Contact support before trying again.');
   // Recheck capability for every new session; never fall back to platform charges.
   // Use Accounts v1, matching the OAuth connection and status checks.
   const account=await stripe.accounts.retrieve(connection.account);
   if(account.id!==connection.account||account.charges_enabled!==true||account.capabilities?.card_payments!=='active')throw fail('This Stripe business is not ready to accept payments. Review its requirements in Stripe.');
   if(!row){
    row={id:crypto.randomUUID(),owner:user.id,invoice:invoice.id,account:connection.account,mode:c.mode,amount,currency:'usd',version,status:'reserved',expires:Math.floor(Date.now()/1000)+3600,created:Date.now()};
    await db.prepare('INSERT INTO novatek_merchant_checkouts(id,owner,invoice,account,mode,amount,currency,version,status,expires,created) VALUES(?,?,?,?,?,?,?,?,?,?,?)').bind(row.id,row.owner,row.invoice,row.account,row.mode,row.amount,row.currency,row.version,row.status,row.expires,row.created).run();
   }
   if(row.created<Date.now()-23*3600000)throw fail('The previous checkout is uncertain. Contact support; a new charge link will not be created.');
   const metadata={application:'novatek_merchant_invoice',novatek_checkout:row.id};
   const session=await stripe.checkout.sessions.create({mode:'payment',managed_payments:{enabled:false},line_items:[{price_data:{currency:row.currency,unit_amount:row.amount,product_data:{name:'Invoice '+row.invoice}},quantity:1}],metadata,payment_intent_data:{metadata},expires_at:row.expires,integration_identifier:'novatek_invoice_qmprxvaz',success_url:c.origin+'/payment-result.html?result=returned',cancel_url:c.origin+'/payment-result.html?result=cancelled'},{stripeAccount:row.account,idempotencyKey:'novatek-invoice:'+row.mode+':'+row.id});
   const target=new URL(session.url);if(target.origin!=='https://checkout.stripe.com')throw fail('Stripe returned an unexpected checkout address.',503);
   row.session=session.id;assertSession(session,row);
   await db.prepare("UPDATE novatek_merchant_checkouts SET session=?,url=?,status='open' WHERE id=?").bind(session.id,target.href,row.id).run();
   return reply({url:target.href,expires:row.expires,status:'open'});
  });
 }catch(e){return reply({error:e.status?e.message:'The checkout result could not be verified. Retry to recover the same request; do not create a separate payment.'},e.status||503)}
}
