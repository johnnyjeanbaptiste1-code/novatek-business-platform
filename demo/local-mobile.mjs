import {randomBytes,timingSafeEqual} from 'node:crypto';
import {trialAccount,trialRecipient,trialSender,trialTemplate} from './worker/mobile-trial.js';
export function trialTransport(token,send=fetch){
 const base='https://api.twilio.com/2010-04-01/Accounts/'+trialAccount;
 const headers={Authorization:'Basic '+Buffer.from(trialAccount+':'+token).toString('base64')};
 async function verify(){const r=await send(base+'.json',{headers,signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('Connection rejected');const a=await r.json();if(a.sid!==trialAccount||a.type!=='Trial'||a.status!=='active')throw Error('Active trial required');return true}
 const states=['accepted','queued','sending','sent','delivered','read','failed','undelivered'];
 return {verify,async send(){
  await verify();
  const r=await send(base+'/Messages.json',{method:'POST',headers:{...headers,'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({To:'whatsapp:'+trialRecipient,From:'whatsapp:'+trialSender,ContentSid:trialTemplate}).toString(),signal:AbortSignal.timeout(15000)});
  if(!r.ok)return {status:'failed',error:'Messaging service rejected the test. Check trial availability and enrollment.'};
  const m=await r.json();if(!/^(SM|MM)[a-f0-9]{32}$/i.test(m.sid||''))throw Error('Missing message reference');return {id:m.sid,status:states.includes(m.status)?m.status:'accepted'};
 },async status(id){
  if(!/^(SM|MM)[a-f0-9]{32}$/i.test(id))throw Error('Invalid reference');
  const r=await send(base+'/Messages/'+id+'.json',{headers,signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('Status unavailable');const m=await r.json();
  if(m.to!=='whatsapp:'+trialRecipient||m.from!=='whatsapp:'+trialSender||!states.includes(m.status))throw Error('Mismatched message');return {status:m.status,error:m.error_code?'Delivery failed. Messaging error '+String(m.error_code).replace(/\D/g,''):null};
 }};
}
export function localMobile({create=trialTransport}={}){
 const token=randomBytes(32).toString('hex'),origin='http://127.0.0.1:4173',overrides={};let busy=false,attempts=0;
 const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data))};
 return {overrides,url:origin+'/local-mobile-setup#'+token,async handle(req,res){
  if(!['/local-mobile-setup','/local-mobile-connect'].includes(req.url))return false;
  if(req.headers.host!=='127.0.0.1:4173'||!['127.0.0.1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)){json(res,403,{error:'Local access only.'});return true}
  if(req.url==='/local-mobile-setup'&&req.method==='GET'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-local'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"});res.end(page);return true}
  const provided=String(req.headers['x-setup-token']||'');
  if(req.method!=='POST'||req.headers.origin!==origin||provided.length!==token.length||!timingSafeEqual(Buffer.from(provided),Buffer.from(token))||req.headers['content-type']!=='application/json'){json(res,403,{error:'Use this session’s private setup link.'});return true}
  if(overrides.MOBILE_TRIAL_SEND){json(res,200,{connected:true,message:'Already connected. No message sent.'});return true}
  if(busy||attempts>=5){json(res,429,{error:'Setup busy or attempt limit reached.'});return true}busy=true;attempts++;
  try{let raw='';for await(const c of req){raw+=c;if(raw.length>2048)throw Error()};const data=JSON.parse(raw);if(!/^[a-f0-9]{32}$/i.test(data.token||''))throw Error();const api=create(data.token);data.token='';raw='';await api.verify();Object.assign(overrides,{MOBILE_TRIAL_SEND:api.send,MOBILE_TRIAL_STATUS:api.status});json(res,200,{connected:true,message:'Trial connection verified. No message sent. Open NovaTek’s message workspace to review and send the fixed WhatsApp test.'})}catch{json(res,400,{error:'Unable to verify an active trial account. Check the token, trial status and internet connection. No credential was saved to disk.'})}finally{busy=false}return true;
 }};
}
const page=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NovaTek · Messaging test connection</title><style>body{font:17px/1.6 system-ui;background:#eff5f4;color:#153b41;padding:24px}main{max-width:560px;margin:5vh auto;background:white;padding:32px;border-radius:20px}input,button{width:100%;box-sizing:border-box;padding:14px;margin:12px 0;border-radius:8px;font:inherit}button{background:#087c71;color:white;border:0}small{display:block}</style><main><b>NOVATEK</b><h1>Connect trial messaging</h1><p>Copy the existing Auth Token from your Twilio account and paste it here. Do not send it in chat.</p><p>This local test allows one fixed WhatsApp template to <b>954-609-8414</b>, with a maximum of five tests daily. It does not enable custom messages, customer campaigns or paid services.</p><form id="form"><label for="token">Twilio Auth Token *</label><input id="token" type="password" required autocomplete="off" maxlength="32"><button>Verify trial connection</button></form><p id="status" role="status"></p><small>The token stays in server memory for this local session. Restarting the preview requires re-entry. Connecting does not send a message.</small><p><a href="/?view=Email">Open message workspace</a></p></main><script nonce="local">const key=location.hash.slice(1);history.replaceState(null,'',location.pathname);document.getElementById('form').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,b=f.querySelector('button'),t=document.getElementById('token'),s=document.getElementById('status');b.disabled=true;const token=t.value;t.value='';s.textContent='Verifying…';try{const r=await fetch('/local-mobile-connect',{method:'POST',headers:{'Content-Type':'application/json','X-Setup-Token':key},body:JSON.stringify({token})});const d=await r.json();s.textContent=d.message||d.error;if(d.connected)f.hidden=true;else b.disabled=false}catch{s.textContent='Could not confirm the connection. Check with NovaTek before retrying.'}});</script></html>`;
