import Stripe from 'stripe';
import {authenticatedUser} from './auth.js';
import {seatSchema} from './team-seats.js';
import {merchantSchema} from './merchant-connect.js';
import {synchronizeMasters} from './branch-sync.js';
import * as BM from '../dist/branch-model.js';
import {cartLines,cartTotal} from '../dist/pos-model.js';
const reply=(d,status=200)=>Response.json(d,{status,headers:{'Cache-Control':'no-store'}});
const fail=(s,status=409)=>Object.assign(Error(s),{status,safe:true});
const mode=env=>env.STRIPE_MODE==='live'?'live':'sandbox';
export const terminalEnabled=env=>env.POS_TERMINAL_ENABLED==='true'&&!!env.STRIPE_TERMINAL_WEBHOOK_SECRET&&(mode(env)==='live'?/^rk_live_/:/^rk_test_/).test(env.STRIPE_TERMINAL_KEY||'');
function client(env){if(!terminalEnabled(env))throw fail('Card readers need their restricted credential, verified webhook and activation setting.',503);return new Stripe(env.STRIPE_TERMINAL_KEY,{apiVersion:'2026-08-26.dahlia',httpClient:Stripe.createFetchHttpClient(),maxNetworkRetries:0,timeout:15000})}
export async function terminalSchema(db){await merchantSchema(db);await db.prepare('CREATE TABLE IF NOT EXISTS novatek_terminal_readers(owner TEXT NOT NULL,branch TEXT NOT NULL,account TEXT NOT NULL,mode TEXT NOT NULL,reader TEXT NOT NULL,location TEXT NOT NULL,PRIMARY KEY(owner,branch),UNIQUE(account,mode,reader))').run();await db.prepare('CREATE TABLE IF NOT EXISTS novatek_terminal_locks(owner TEXT PRIMARY KEY,token TEXT NOT NULL,expires INTEGER NOT NULL)').run()}
async function locked(db,owner,fn){const token=crypto.randomUUID(),now=Date.now(),r=await db.prepare('INSERT INTO novatek_terminal_locks VALUES(?,?,?) ON CONFLICT(owner) DO UPDATE SET token=excluded.token,expires=excluded.expires WHERE novatek_terminal_locks.expires<=?').bind(owner,token,now+90000,now).run();if(!r.meta.changes)throw fail('A reader operation is in progress. Check status shortly.');try{return await fn()}finally{await db.prepare('DELETE FROM novatek_terminal_locks WHERE owner=? AND token=?').bind(owner,token).run()}}
async function read(db,owner){const row=await db.prepare('SELECT revision,data FROM novatek_branch_store WHERE owner=?').bind(owner).first();if(!row)throw fail('Set up and synchronize the branch first.');return {...row,data:JSON.parse(row.data)}}
async function write(db,owner,snapshot,data){if(JSON.stringify(data).length>4000000)throw fail('Branch storage limit reached.');const r=await db.prepare('UPDATE novatek_branch_store SET data=?,revision=revision+1 WHERE owner=? AND revision=?').bind(JSON.stringify(data),owner,snapshot.revision).run();return r.meta.changes===1}
async function mutate(db,owner,fn){for(let n=0;n<5;n++){const s=await read(db,owner),result=fn(s.data);if(await write(db,owner,s,s.data))return result}throw fail('Records changed. Retry status; do not start a second payment.')}
async function actorFor(db,user,owner,data){if(user.id===owner)return {id:user.id,role:'Owner'};await seatSchema(db);const seat=await db.prepare('SELECT r.id FROM novatek_seat_reservations r JOIN novatek_viewer_invites i ON i.seat_id=r.id WHERE r.owner_id=? AND r.revoked=0 AND i.accepted_user=?').bind(owner,user.id).first();const grant=data.grants.find(g=>g.member===user.id);if(!seat||!grant||!['Owner','Manager','Staff'].includes(grant.role))throw fail('No register access.',403);return {...grant,id:user.id}}
function branchAccess(d,actor,branchId){const b=d.branches.find(b=>b.id===branchId&&!b.archived);if(!b||!BM.access(actor,b.id)||!['Owner','Manager','Staff'].includes(actor.role))throw fail('No access to this register.',403);if(b.companyId!=='main')throw fail('Connect a separate merchant account before enabling card readers for another legal entity.');return b}
async function merchant(db,owner,env){const row=await db.prepare('SELECT * FROM novatek_merchant_connections WHERE owner=?').bind(owner).first();if(!row||row.mode!==mode(env)||row.status!=='ready')throw fail('Connect this business’s Stripe account first.');return row}
const options=(account,key)=>({stripeAccount:account,...(key?{idempotencyKey:key}:{})});
const ticket=(d,id)=>d.posTickets?.find(r=>r.id===id)||(()=>{throw fail('Payment order not found.',404)})();
function summary(r){return {ticketId:r.id,status:r.status,version:r.version,amount:r.total,phase:r.terminal?.phase,mode:r.terminal?.mode,paymentStatus:r.terminal?.paymentStatus||'',message:r.terminal?.message||'',reader:r.terminal?.reader||''}}
function validatePI(pi,r){const a=r.terminal;if(!pi||pi.id!==a.pi||pi.livemode!==(a.mode==='live')||pi.amount!==a.amount||pi.currency!==a.currency||pi.metadata?.novatek_pos!==r.id||pi.metadata?.novatek_owner!==a.owner||pi.metadata?.novatek_attempt!==a.id||pi.capture_method!=='automatic'||!pi.payment_method_types?.includes('card_present'))throw fail('Payment verification mismatch. Contact NovaTek support.',503)}
async function ensureIntent(db,owner,stripe,id){let r=ticket((await read(db,owner)).data,id),a=r.terminal;if(!a.pi){if(Date.now()-a.created>20*60*60*1000)throw fail('This unconfirmed attempt is too old to retry safely. Review it in Stripe before releasing the order.');const pi=await stripe.paymentIntents.create({amount:a.amount,currency:a.currency,payment_method_types:['card_present'],capture_method:'automatic',metadata:{novatek_pos:r.id,novatek_owner:owner,novatek_attempt:a.id}},options(a.account,'nv-pos-'+a.id));await mutate(db,owner,d=>{const x=ticket(d,id);if(!x.terminal.pi){x.terminal.pi=pi.id;x.terminal.phase='Ready for reader'}});r=ticket((await read(db,owner)).data,id)}return r}
export async function reconcileTerminal(db,owner,stripe,id){let r=ticket((await read(db,owner)).data,id);if(!r.terminal?.pi)return summary(r);const pi=await stripe.paymentIntents.retrieve(r.terminal.pi,{},options(r.terminal.account));validatePI(pi,r);
 if(pi.status==='succeeded'){
  if(pi.amount_received!==r.terminal.amount)throw fail('Received amount needs review.',503);
  await mutate(db,owner,d=>{const x=ticket(d,id);if(x.status==='Completed')return;x.terminal.paymentStatus='succeeded';
   try{const working=structuredClone(d),pending=ticket(working,id);pending.status='Held';
    const a=x.terminal,result=BM.apply(working,'pos.checkout',{...a.payload,ticketId:id,ticketVersion:pending.version,method:'External payment',reference:pi.id,paymentConfirmed:true,expectedTotal:a.amount},{id:a.actor,role:'Owner'},'terminal-finish-'+a.id);
    const done=ticket(result.data,id);done.terminal={...a,paymentStatus:'succeeded',phase:'Paid',message:''};done.method='Card reader';for(const sale of result.data.sales.filter(s=>done.saleIds.includes(s.id)))sale.method='Card reader';Object.assign(d,result.data);
   }catch{ x.terminal.phase='Payment received — review needed';x.terminal.message='Payment received. Stock or price reconciliation needs owner review. Do not charge again.';}
  });
 }else if(pi.status==='canceled')await mutate(db,owner,d=>{const x=ticket(d,id);if(x.status!=='Completed'){x.status='Held';x.version++;x.terminal.phase='Cancelled';x.terminal.paymentStatus='canceled';x.terminal.message='Payment cancelled. The held order can be resumed.';}});
 else await mutate(db,owner,d=>{const x=ticket(d,id);x.terminal.paymentStatus=pi.status;if(pi.last_payment_error){x.terminal.phase='Payment declined';x.terminal.message='Payment was not completed. Retry the reader or cancel this payment.';}});
 return summary(ticket((await read(db,owner)).data,id));
}
async function dispatch(db,owner,stripe,id,retry=false){const r=await ensureIntent(db,owner,stripe,id),a=r.terminal;const pi=await stripe.paymentIntents.retrieve(a.pi,{},options(a.account));validatePI(pi,r);if(['succeeded','canceled','processing','requires_capture'].includes(pi.status))return reconcileTerminal(db,owner,stripe,id);
 const reader=await stripe.terminal.readers.retrieve(a.reader,{},options(a.account));if(reader.action?.status==='in_progress'){if(reader.action?.process_payment_intent?.payment_intent===a.pi)return summary(r);throw fail('This reader is busy with another payment.');}
 if(a.phase==='Waiting for card'&&!retry)return summary(r);
 if(retry&&pi.status!=='requires_payment_method')throw fail('Check payment status before retrying.');
 const seq=(a.seq||0)+(retry?1:0);await mutate(db,owner,d=>{const x=ticket(d,id);x.terminal.seq=seq;x.terminal.phase='Waiting for card';x.terminal.message='Present the card at the selected reader. Check status before retrying.'});
 await stripe.terminal.readers.processPaymentIntent(a.reader,{payment_intent:a.pi},options(a.account,'nv-pos-process-'+a.id+'-'+seq));return summary(ticket((await read(db,owner)).data,id));
}
async function reserve(db,owner,actor,p,connection,assigned,env){
 const snapshot=await read(db,owner),workspace=await db.prepare('SELECT data FROM novatek_workspace WHERE id=?').bind('user:'+owner).first(),vendors=await db.prepare('SELECT data FROM novatek_vendor_store WHERE owner=?').bind(owner).first();
 const d=synchronizeMasters(snapshot.data,workspace?JSON.parse(workspace.data):{},vendors?JSON.parse(vendors.data):{});const b=branchAccess(d,actor,p.branchId);
 const current=d.posTickets?.find(r=>r.id===(p.ticketId||p.cartId));
 if(current&&current.branchId!==b.id)throw fail('Order belongs to another branch.',403);if(current?.status==='Payment pending'){if(current.terminal?.account!==connection.account||current.terminal?.mode!==mode(env))throw fail('Merchant connection changed. Contact support.',409);return current.id;}
 if(current?.status==='Completed')throw fail('This order is already paid. Open its receipt.');
 const lines=cartLines(d,b.id,p.lines,BM),amount=cartTotal(lines);if(amount<50||amount>99999999||amount!==p.expectedTotal)throw fail('Review the current cart total before charging.');
 const currency=String(d.companies.find(c=>c.id===b.companyId)?.currency||'USD').toLowerCase();if(currency!=='usd')throw fail('This initial reader integration supports USD businesses only.');
 for(const l of lines){const product=d.products.find(x=>x.id===l.productId),own=current?.status==='Held'&&current.kitchenStatus?(current.lines.find(x=>x.productId===l.productId)?.qty||0):0;if(product.type==='Product'&&l.qty>BM.stock(d,b.id,l.productId).available+own)throw fail('Insufficient available stock.');}
 const effective={...p,lines};if(current?.status==='Held'){effective.ticketId=current.id;effective.ticketVersion=p.ticketVersion}
 const result=BM.apply(d,'pos.hold',effective,actor,crypto.randomUUID()),r=ticket(result.data,result.target);r.status='Payment pending';r.version++;
 r.terminal={id:crypto.randomUUID(),owner,account:connection.account,mode:mode(env),reader:assigned.reader,location:assigned.location,amount,currency,actor:actor.id,phase:'Reserved',pi:null,created:Date.now(),payload:{branchId:b.id,cartId:r.id,lines:r.lines,clientId:r.clientId,label:r.label,note:r.note,diningMode:r.diningMode,tableId:r.tableId}};
 // Preserve stock/catalog checks across concurrent workspace edits as well as branch writes.
 const serialized=JSON.stringify(result.data);if(serialized.length>4000000)throw fail('Branch storage limit reached.');
 const saved=await db.prepare("UPDATE novatek_branch_store SET data=?,revision=revision+1 WHERE owner=? AND revision=? AND COALESCE((SELECT data FROM novatek_workspace WHERE id=?),'{}')=? AND COALESCE((SELECT data FROM novatek_vendor_store WHERE owner=?),'{}')=?").bind(serialized,owner,snapshot.revision,'user:'+owner,workspace?.data||'{}',owner,vendors?.data||'{}').run();if(!saved.meta.changes)throw fail('Records changed. Refresh the cart before charging.');return r.id;
}
async function webhook(request,env,stripe){if(!env.STRIPE_TERMINAL_WEBHOOK_SECRET)return reply({error:'Reader event verification is not configured.'},503);let event;try{const raw=await request.text();if(raw.length>256000)return reply({error:'Event too large.'},413);event=await stripe.webhooks.constructEventAsync(raw,request.headers.get('stripe-signature'),env.STRIPE_TERMINAL_WEBHOOK_SECRET)}catch{return reply({error:'Invalid event signature.'},400)}
 if(event.livemode!==(mode(env)==='live'))return reply({ignored:true});const object=event.data?.object;const id=event.type?.startsWith('payment_intent.')?object?.id:event.type?.startsWith('terminal.reader.action_')?object?.action?.process_payment_intent?.payment_intent:null;if(!id||!event.account)return reply({ignored:true});
 const pi=await stripe.paymentIntents.retrieve(id,{},options(event.account));const owner=pi.metadata?.novatek_owner,cart=pi.metadata?.novatek_pos;if(!owner||!cart||!event.account)return reply({ignored:true});
 const row=await env.DB.prepare('SELECT data FROM novatek_branch_store WHERE owner=?').bind(owner).first(),r=row&&JSON.parse(row.data).posTickets?.find(r=>r.id===cart);if(!r||r.terminal?.account!==event.account||r.terminal?.pi!==id)return reply({ignored:true});
 await locked(env.DB,owner,()=>reconcileTerminal(env.DB,owner,stripe,cart));return reply({received:true});
}
export async function terminalEndpoint(request,env,dependencies={}){
 if(!env.DB)return reply({error:'Payment storage is unavailable.'},503);
 if(env.RECOVERY_MODE==='true'||env.NOVATEK_RECOVERY_MODE==='true'||env.RECOVERY_READ_ONLY==='true')return reply({error:'Payments are disabled on the recovery host.'},403);
 const url=new URL(request.url),action=url.pathname.split('/').pop();
 try{
  await terminalSchema(env.DB);
  if(action==='webhook'){if(request.method!=='POST')return reply({error:'Method not allowed.'},405);return await webhook(request,env,dependencies.stripe||client(env));}
  const user=await (dependencies.authenticatedUser||authenticatedUser)(request,env);if(!user)throw fail('Sign in first.',401);
  const owner=url.searchParams.get('owner')||user.id,snapshot=await read(env.DB,owner),actor=await actorFor(env.DB,user,owner,snapshot.data);
  if(!['GET','POST'].includes(request.method))throw fail('Method not allowed.',405);
  if(request.method==='POST'&&request.headers.get('Origin')!==url.origin)throw fail('Invalid origin.',403);
  let p={};if(request.method==='POST'){const raw=await request.text();if(raw.length>50000)throw fail('Request too large.',413);try{p=JSON.parse(raw)}catch{throw fail('Invalid request.',400)}}
  const branchId=p.branchId||url.searchParams.get('branch');branchAccess(snapshot.data,actor,branchId);
  const assigned=await env.DB.prepare('SELECT * FROM novatek_terminal_readers WHERE owner=? AND branch=? AND mode=?').bind(owner,branchId,mode(env)).first();
  if(action==='config'&&request.method==='GET')return reply({enabled:terminalEnabled(env),mode:mode(env),assigned:assigned?{reader:assigned.reader,location:assigned.location}:null,canConfigure:actor.role==='Owner',message:terminalEnabled(env)?assigned?'Reader assigned. Check its online status before charging.':'Assign a reader to this branch.':'Reader charging needs a restricted Stripe Terminal key and verified payment webhook. No purchases are made here.'});
  if(!terminalEnabled(env))throw fail('Card-reader charging has not been activated. Ask the platform owner to configure it.',503);
  const stripe=dependencies.stripe||client(env),connection=await merchant(env.DB,owner,env);
  if(action==='readers'&&request.method==='GET'){if(actor.role!=='Owner')throw fail('Only the owner can configure readers.',403);const list=await stripe.terminal.readers.list({limit:100},options(connection.account));return reply({readers:list.data.map(r=>({id:r.id,label:r.label,status:r.status,location:typeof r.location==='string'?r.location:r.location?.id,type:r.device_type}))})}
  if(action==='assign'&&request.method==='POST'){if(actor.role!=='Owner')throw fail('Only the owner can assign a reader.',403);const reader=await stripe.terminal.readers.retrieve(p.reader,{},options(connection.account)),location=typeof reader.location==='string'?reader.location:reader.location?.id;if(!location||reader.livemode!==(mode(env)==='live'))throw fail('Select a reader in the correct Stripe mode with a location.');await env.DB.prepare('INSERT INTO novatek_terminal_readers VALUES(?,?,?,?,?,?) ON CONFLICT(owner,branch) DO UPDATE SET account=excluded.account,mode=excluded.mode,reader=excluded.reader,location=excluded.location').bind(owner,branchId,connection.account,mode(env),reader.id,location).run();return reply({assigned:true})}
  if(request.method!=='POST')throw fail('Method not allowed.',405);
  if(!['start','status','retry','cancel','simulate'].includes(action))throw fail('Unknown reader action.',404);
  return await locked(env.DB,owner,async()=>{
   let id=p.ticketId||p.cartId;
   if(action==='start'){
    if(!assigned||assigned.account!==connection.account)throw fail('Assign this branch’s reader first.');
    const account=await stripe.accounts.retrieve(connection.account);if(account.id!==connection.account||!account.charges_enabled||account.country!=='US'||account.capabilities?.card_payments!=='active')throw fail('This reader release needs a US merchant with active card payments.');
    const reader=await stripe.terminal.readers.retrieve(assigned.reader,{},options(connection.account));if(reader.status!=='online'||reader.livemode!==(mode(env)==='live'))throw fail('The assigned reader is offline or in another mode.');
    id=await reserve(env.DB,owner,actor,p,connection,assigned,env);return reply(await dispatch(env.DB,owner,stripe,id));
   }
   const r=ticket((await read(env.DB,owner)).data,id);if(r.branchId!==branchId||r.terminal?.account!==connection.account||r.terminal?.mode!==mode(env))throw fail('Payment is outside this branch or merchant.',403);
   if(action==='status')return reply(await reconcileTerminal(env.DB,owner,stripe,id));
   if(action==='retry'){if(r.status!=='Payment pending')throw fail('Only a pending payment can be retried.');return reply(await dispatch(env.DB,owner,stripe,id,true))}
   if(action==='simulate'){if(mode(env)==='live'||actor.role!=='Owner')throw fail('Simulation is available only to owners in Stripe sandbox mode.',403);await stripe.testHelpers.terminal.readers.presentPaymentMethod(r.terminal.reader,{card_present:{number:p.outcome==='decline'?'4000000000000002':'4242424242424242'}},options(connection.account));return reply(await reconcileTerminal(env.DB,owner,stripe,id))}
   if(r.status==='Completed')throw fail('This payment is already complete. Use the refund workflow.');
   const ensured=await ensureIntent(env.DB,owner,stripe,id),reader=await stripe.terminal.readers.retrieve(ensured.terminal.reader,{},options(connection.account));
   if(reader.action?.status==='in_progress'&&reader.action?.process_payment_intent?.payment_intent===ensured.terminal.pi)await stripe.terminal.readers.cancelAction(reader.id,{},options(connection.account));
   const pi=await stripe.paymentIntents.retrieve(ensured.terminal.pi,{},options(connection.account));validatePI(pi,ensured);if(!['succeeded','canceled'].includes(pi.status))await stripe.paymentIntents.cancel(pi.id,{},options(connection.account,'nv-pos-cancel-'+ensured.terminal.id));return reply(await reconcileTerminal(env.DB,owner,stripe,id));
  });
 }catch(e){return reply({error:e.safe?e.message:'Reader service could not complete the request. Check payment status before retrying.'},e.status||503)}
}
