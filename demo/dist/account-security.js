import {authClient} from './auth-client.js';
const $=id=>document.getElementById(id);
let client,factorId,busy=false;
const show=message=>{$('status').textContent=message};
async function bounded(promise){let timer;try{return await Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('The account service did not respond. Check your connection and sign in again.')),15000)})])}finally{clearTimeout(timer)}}
async function refresh(){
 if(busy)return;busy=true;$('refresh').disabled=true;
 try{
  show('Checking security status…');client=await bounded(authClient());
  const {data,error}=await bounded(client.auth.getUser());if(error||!data.user)throw Error('Sign in to your NovaTek account to manage security.');
  $('account').textContent='Signed in as '+data.user.email;
  const factors=await bounded(client.auth.mfa.listFactors());if(factors.error)throw factors.error;
  const verified=factors.data.totp.some(f=>f.status==='verified');
  $('enroll').hidden=verified;
  if(verified){$('setup').hidden=true;$('qr').removeAttribute('src');$('code').value='';factorId=null;show('Authenticator enabled. Your account requires a verification code when signing in.');}
  else show('Authenticator not enabled for this account. Select Set up authenticator to continue.');
 }catch(error){show(error.message)}finally{busy=false;$('refresh').disabled=false}
}
$('refresh').addEventListener('click',refresh);
$('enroll').addEventListener('click',async()=>{
 if(busy||!client)return;busy=true;$('enroll').disabled=true;
 try{
  if(!factorId){const {data,error}=await bounded(client.auth.mfa.enroll({factorType:'totp',friendlyName:'NovaTek authenticator'}));if(error)throw error;factorId=data.id;
   const svg=data.totp.qr_code.replace(/^data:image\/svg\+xml;utf-8,/, '');$('qr').src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  }
  $('setup').hidden=false;show('Complete the verification below to enable your authenticator.');$('code').focus();
 }catch(error){show(error.message)}finally{busy=false;$('enroll').disabled=false}
});
$('verify').addEventListener('submit',async event=>{
 event.preventDefault();if(busy||!factorId)return;busy=true;const button=event.currentTarget.querySelector('button');button.disabled=true;
 try{
  const {error}=await bounded(client.auth.mfa.challengeAndVerify({factorId,code:$('code').value.trim()}));if(error)throw error;
  localStorage.removeItem('novatek-trusted-offline-v1');$('setup').hidden=true;$('qr').removeAttribute('src');$('code').value='';factorId=null;
  busy=false;await refresh();
 }catch(error){show(error.message)}finally{busy=false;button.disabled=false}
});
refresh();
