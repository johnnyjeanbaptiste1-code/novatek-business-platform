import nodemailer from 'nodemailer';
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {deliverySchema,processOutbox} from './worker/message-delivery.js';

export function smtpTransport(password,create=nodemailer.createTransport){
 const transport=create({host:'smtp.ionos.com',port:587,secure:false,requireTLS:true,tls:{minVersion:'TLSv1.2',rejectUnauthorized:true},auth:{user:'info@novatekbusinesssolutions.com',pass:password},connectionTimeout:15000,greetingTimeout:15000,socketTimeout:20000,logger:false,debug:false,disableFileAccess:true,disableUrlAccess:true});
 return {verify:()=>transport.verify(),send:async message=>{
  const result=await transport.sendMail({from:message.from||'NovaTek Business Solutions <info@novatekbusinesssolutions.com>',replyTo:message.replyTo||'info@novatekbusinesssolutions.com',to:message.recipient,subject:message.subject,text:message.body,messageId:'<novatek-'+message.id+'@novatekbusinesssolutions.com>'});
  if(!result.accepted?.includes(message.recipient)||result.rejected?.length)throw Error('Recipient not accepted');
  return {id:result.messageId};
 }};
}

// Local-only setup. Nothing in this module is included in the hosted Worker bundle.
export function localEmail(DB,{create=smtpTransport}={}){
 const token=randomBytes(32).toString('hex'),origin='http://127.0.0.1:4173',overrides={};
 let busy=false,connected=false,attempts=0,testId=null;
 const response=(res,status,body)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(body))};
 return {overrides,url:origin+'/local-email-setup#'+token,async handle(req,res){
  if(!['/local-email-setup','/local-email-connect'].includes(req.url))return false;
  if(req.headers.host!=='127.0.0.1:4173'||!['127.0.0.1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)){response(res,403,{error:'Local access only.'});return true}
  if(req.url==='/local-email-setup'&&req.method==='GET'){
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-novatek-local'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'"});res.end(page);return true;
  }
  const provided=String(req.headers['x-setup-token']||'');
  if(req.method!=='POST'||req.headers.origin!==origin||provided.length!==token.length||!timingSafeEqual(Buffer.from(provided),Buffer.from(token))||req.headers['content-type']!=='application/json'){response(res,403,{error:'Open the private setup link from this session.'});return true}
  if(connected){response(res,200,{connected:true,message:'Already connected. No additional test email was sent.'});return true}
  if(busy||attempts>=5){response(res,429,{error:'Setup busy or attempt limit reached. Restart the local preview to try again.'});return true}
  busy=true;attempts++;
  try{
   let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>4096)throw Error('Too large')}
   const input=JSON.parse(raw);if(typeof input.password!=='string'||!input.password||input.password.length>1024)throw Error('Invalid password');
   const smtp=create(input.password);input.password='';raw='';await smtp.verify();
   Object.assign(overrides,{SEND_EMAIL:smtp.send,EMAIL_DELIVERY_ENABLED:'true',EMAIL_FROM:'info@novatekbusinesssolutions.com',EMAIL_TEST_RECIPIENTS:'johnnyjeanbaptiste1@gmail.com',OUTBOX_SCHEDULER_ENABLED:'true'});connected=true;
   response(res,200,{connected:true,message:'Connection verified. Paid sending is disabled in this preview. No test email was sent or queued.'});
  }catch{response(res,400,{error:connected?'Connected, but the test could not be confirmed. Do not resend yet.':'Connection not verified. Check the mailbox password and internet connection. No password has been saved to disk.'})}finally{busy=false}
  return true;
 }};
}

const page=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NovaTek · Connect business email</title><style>body{font:17px/1.6 system-ui;background:#eff5f4;color:#153b41;margin:0;padding:24px}main{max-width:560px;margin:6vh auto;background:white;padding:32px;border-radius:20px;box-shadow:0 12px 50px #1232}h1{line-height:1.2}label,input,button{display:block;width:100%;box-sizing:border-box}input{padding:14px;margin:8px 0 20px;border:1px solid #a6bcb8;border-radius:8px;font-size:18px}button{padding:15px;background:#087c71;color:white;border:0;border-radius:9px;font-weight:700;font-size:16px}button:disabled{opacity:.55}small{display:block;margin:16px 0;color:#536b6f}#result{white-space:pre-wrap}</style><main><b>NOVATEK</b><h1>Connect business email</h1><p>Sender: <strong>info@novatekbusinesssolutions.com</strong></p><p>Enter your IONOS mailbox password here. This verifies your mailbox connection. Sending remains disabled in this testing workspace.</p><form id="setup"><label for="password">Mailbox password *</label><input id="password" type="password" autocomplete="off" required maxlength="1024"><button id="connect">Verify connection only</button></form><p id="result" role="status" aria-live="polite"></p><small>Encrypted connection to IONOS. Password held in server memory only; re-entry is needed after a server restart. Maximum 20 test messages daily, only to the approved inbox. No subscription or paid upgrade.</small></main><script nonce="novatek-local">const token=location.hash.slice(1);history.replaceState(null,'',location.pathname);document.getElementById('setup').addEventListener('submit',async e=>{e.preventDefault();const b=document.getElementById('connect'),p=document.getElementById('password'),r=document.getElementById('result');b.disabled=true;r.textContent='Connecting securely…';const password=p.value;p.value='';try{const response=await fetch('/local-email-connect',{method:'POST',headers:{'Content-Type':'application/json','X-Setup-Token':token},body:JSON.stringify({password})});const data=await response.json();r.textContent=data.message||data.error;if(!data.connected)b.disabled=false;else document.getElementById('setup').hidden=true}catch{r.textContent='Connection result could not be confirmed. Please ask to check the connection before trying again.'}});</script></html>`;
