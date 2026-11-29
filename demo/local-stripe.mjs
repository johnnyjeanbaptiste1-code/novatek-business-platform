import {createWebhookListener} from './local-stripe-listener.mjs';
import {randomBytes,timingSafeEqual} from 'node:crypto';
import catalog from './worker/stripe-sandbox-prices.json' with {type:'json'};

// Local-only credential handoff. No secrets are returned or written to disk.
export async function verifySandboxKey(key,send=fetch){
 if(!/^rk_test_[A-Za-z0-9]{16,}$/.test(key||''))throw Error('Use a restricted test key beginning rk_test_.');
 const headers={Authorization:'Bearer '+key,'Stripe-Version':'2026-08-26.dahlia'};
 const get=async path=>{
  const stage=path==='account'?'account details':'plan prices';let r;
  try{r=await send('https://api.stripe.com/v1/'+path,{headers,signal:AbortSignal.timeout(15000)})}catch{throw Error('Could not reach Stripe while checking '+stage+'. Check the internet connection and try again.')}
  if(!r.ok){
   // Never return Stripe's raw error: it can contain portions of the supplied key.
   let code='';try{const data=await r.json();code=data.error?.code||''}catch{}
   if(code==='api_key_expired')throw Error('Stripe reports that this restricted test key has expired. Use an active sandbox restricted key.');
   if(r.status===401)throw Error('Stripe rejected the key (401). Copy the complete active restricted test key from NovaTek Business Solutions Inc sandbox.');
   if(r.status===403)throw Error('Stripe denied access to '+stage+' (403). Check the restricted key’s read permission for '+stage+' and any IP restrictions. Do not enable all permissions.');
   if(r.status===404)throw Error('Stripe could not find the expected '+stage+' (404). Check that the key is from NovaTek Business Solutions Inc sandbox.');
   if(r.status===429)throw Error('Stripe is temporarily limiting verification requests (429). Wait before trying again.');
   throw Error('Stripe could not verify '+stage+' (HTTP '+r.status+'). No billing connection was saved.');
  }
  try{return await r.json()}catch{throw Error('Stripe returned an unreadable response while checking '+stage+'.')}
 };
 const account=await get('account');if(account.id!==catalog.account)throw Error('This key belongs to another Stripe account. Select NovaTek Business Solutions Inc sandbox.');
 for(const price of catalog.prices){const p=await get('prices/'+price.id);if(p.livemode!==false||!p.active||p.unit_amount!==price.amount||p.currency!==price.currency||p.recurring?.interval!==price.interval||p.recurring?.interval_count!==1)throw Error('The sandbox price catalog does not match the approved plans.');}
 return true;
}
export function localStripe({verify=verifySandboxKey,enableListener=false,now=Date.now,listenerFactory=createWebhookListener}={}){
 const token=randomBytes(32).toString('hex'),origin='http://127.0.0.1:4173',overrides={};let busy=false,attempts=0,windowStart=now();const listener=enableListener?listenerFactory(overrides):null;
 const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data))};
 return {overrides,stop:()=>listener?.stop(),url:origin+'/local-stripe-setup#'+token,async handle(req,res){
  if(!['/local-stripe-setup','/local-stripe-connect'].includes(req.url))return false;
  if(req.headers.host!=='127.0.0.1:4173'||!['127.0.0.1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)){json(res,403,{error:'Local access only.'});return true}
  if(req.url==='/local-stripe-setup'&&req.method==='GET'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-local'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"});res.end(page);return true}
  const supplied=Buffer.from(String(req.headers['x-setup-token']||'')),expected=Buffer.from(token);
  if(req.method!=='POST'||req.headers.origin!==origin||supplied.length!==expected.length||!timingSafeEqual(supplied,expected)||req.headers['content-type']!=='application/json'){json(res,403,{error:'Use the private setup link for this session.'});return true}
  let data;
  try{let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>2048)throw Error()};data=JSON.parse(raw);if(!data||Array.isArray(data)||typeof data!=='object')throw Error()}catch{json(res,400,{error:'Invalid setup request.'});return true}
  const keyVerified=()=>!!overrides.STRIPE_RESTRICTED_KEY;
  if(data.action==='status'){json(res,200,{keyVerified:keyVerified(),connected:!!overrides.STRIPE_WEBHOOK_SECRET,busy});return true}
  if(busy){json(res,409,{error:'A connection check is already running. Please wait.',keyVerified:keyVerified()});return true}
  const retry=data.action==='retry';
  const key=retry?overrides.STRIPE_RESTRICTED_KEY:typeof data.key==='string'?data.key.trim():'';
  if(!/^rk_test_[A-Za-z0-9]{16,}$/.test(key||'')){json(res,400,{error:retry?'Enter your restricted test key first.':'Paste the complete restricted test key beginning rk_test_. Empty entries do not use an attempt.',keyVerified:keyVerified()});return true}
  if(now()-windowStart>=60000){windowStart=now();attempts=0}
  if(attempts>=5){const retryAfter=Math.max(1,Math.ceil((60000-(now()-windowStart))/1000));json(res,429,{error:'Please wait '+retryAfter+' seconds before another connection check.',retryAfter,keyVerified:keyVerified()});return true}
  busy=true;attempts++;
  try{await verify(key);overrides.STRIPE_MODE='sandbox';overrides.STRIPE_RESTRICTED_KEY=key;data.key='';if(listener)await listener.start(key);json(res,200,{connected:true,keyVerified:true,message:listener?'Sandbox key and payment-event listener connected. No checkout or payment was created. Ready to test with the invited customer account.':'Restricted sandbox key verified against all eight NovaTek prices. No checkout or payment was created. Payment-event forwarding must be connected before checkout testing.'})}
  catch(err){json(res,400,{error:String(err.message||'Connection check failed.').replace(/(?:rk|sk|pk)_(?:test|live)_[A-Za-z0-9]+/g,'[redacted]'),keyVerified:keyVerified()})}finally{busy=false}return true;
 }};
}
const page=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NovaTek · Stripe sandbox setup</title><style>body{font:17px/1.6 system-ui;background:#eff5f4;color:#153b41;padding:24px}main{max-width:600px;margin:4vh auto;background:white;padding:32px;border-radius:20px}input,button{width:100%;box-sizing:border-box;padding:14px;margin:12px 0;border-radius:8px;font:inherit}button{background:#087c71;color:white;border:0}small{display:block}</style><main><b>NOVATEK</b><h1>Connect test billing</h1><p>Use <b>NovaTek Business Solutions Inc sandbox</b>. Enter a restricted test key beginning <b>rk_test_</b>. Live keys are rejected.</p><p>Required access: account details and prices (read); customers and Checkout Sessions (write); subscriptions (read); customer portal sessions (write). No transfers or payouts access is needed.</p><form id="form"><label for="key">Restricted sandbox key *</label><input id="key" type="password" required autocomplete="off" maxlength="256" pattern="rk_test_[A-Za-z0-9]{16,}"><button>Verify sandbox connection</button></form><button id="retry" type="button" hidden>Retry payment-event connection</button><p id="status" role="status"></p><small>The key stays in this local server session. Do not paste it into chat. This step checks the account and prices, then connects Stripe sandbox payment events to this local preview. It does not take payments or activate a plan.</small><p>Next: test checkout with your separate test customer after the event listener connects. Your owner account remains free.</p></main><script nonce="local">
const token=location.hash.slice(1);history.replaceState(null,'',location.pathname);
const f=document.getElementById('form'),b=f.querySelector('button'),i=document.getElementById('key'),s=document.getElementById('status'),retry=document.getElementById('retry');
async function request(body){const r=await fetch('/local-stripe-connect',{method:'POST',headers:{'Content-Type':'application/json','X-Setup-Token':token},body:JSON.stringify(body)});return r.json()}
function show(d){s.textContent=d.message||d.error||'';f.hidden=!!d.keyVerified;retry.hidden=!d.keyVerified||!!d.connected;if(d.retryAfter){b.disabled=retry.disabled=true;setTimeout(()=>{b.disabled=retry.disabled=false},d.retryAfter*1000)}}
async function connect(body){b.disabled=retry.disabled=true;s.textContent='Checking sandbox prices and connecting payment events…';try{const d=await request(body);b.disabled=retry.disabled=false;show(d)}catch{s.textContent='Could not confirm the result. Check connection status before retrying.';b.disabled=retry.disabled=false}}
f.addEventListener('submit',e=>{e.preventDefault();const key=i.value.trim();if(!/^rk_test_[A-Za-z0-9]{16,}$/.test(key)){s.textContent='Paste the complete restricted test key first.';return}i.value='';connect({key})});
retry.addEventListener('click',()=>connect({action:'retry'}));
request({action:'status'}).then(d=>{if(d.keyVerified)show({...d,message:d.connected?'Sandbox payment-event connection is active.':'Your key is verified. Retry the payment-event connection without entering it again.'})}).catch(()=>{});
</script></html>`;
