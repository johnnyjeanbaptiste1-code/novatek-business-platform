import {authClient,authHeaders} from './auth-client.js';
const $=id=>document.getElementById(id);
let ready=false,busy=false,downloadUrl;
const show=message=>{$('status').textContent=message};
async function bounded(promise){let timer;try{return await Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Account check timed out. Check your connection and sign in again.')),20000)})])}finally{clearTimeout(timer)}}
async function request(body){
 const headers=await bounded(authHeaders());const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),120000);
 try{const response=await fetch('/api/hosting-recovery',{method:body?'POST':'GET',cache:'no-store',signal:controller.signal,headers:{...headers,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});const data=await response.json();if(!response.ok)throw Error(data.error||'Recovery request failed.');return data}finally{clearTimeout(timer)}
}
async function checkAccess(){
 try{const client=await bounded(authClient()),{data,error}=await bounded(client.auth.getUser());if(error||!data.user)throw Error('Sign in with the platform-owner account.');$('account').textContent='Signed in as '+data.user.email;
 const assurance=await bounded(client.auth.mfa.getAuthenticatorAssuranceLevel());if(assurance.error)throw assurance.error;if(assurance.data.currentLevel!=='aal2')throw Error('Sign in again and enter your authenticator code before exporting.');
 await request();ready=true;$('export-section').hidden=false;show('Owner access and two-factor sign-in verified. Ready to export.');
 }catch(error){show(error.message)}
}
$('export-form').addEventListener('submit',async event=>{
 event.preventDefault();if(!ready||busy)return;const publicKey=$('public-key').value.trim();
 if(!/^-----BEGIN PUBLIC KEY-----[\s\S]+-----END PUBLIC KEY-----$/.test(publicKey)||publicKey.includes('PRIVATE')){show('Use only a recovery PUBLIC key. Never enter a private key here.');return}
 busy=true;$('export-button').disabled=true;$('download-area').hidden=true;show('Creating encrypted backup. Keep this page open…');
 try{const envelope=await request({action:'portable-bundle',publicKey});if(envelope.format!=='novatek-portable-recovery-v1'||typeof envelope.wrappedKey!=='string'||typeof envelope.payload!=='string')throw Error('The server did not return a valid encrypted backup.');
 if(downloadUrl)URL.revokeObjectURL(downloadUrl);downloadUrl=URL.createObjectURL(new Blob([JSON.stringify(envelope)],{type:'application/json'}));const link=$('download');link.href=downloadUrl;link.download='novatek-portable-recovery-'+new Date().toISOString().slice(0,10)+'.json';$('encrypted-text').value=JSON.stringify(envelope);$('download-area').hidden=false;show('Encrypted backup prepared. Download it below. A separate restore is still required to verify recovery.');
 }catch(error){show(error.name==='AbortError'?'Export timed out. No completed backup has been confirmed.':error.message)}finally{busy=false;$('export-button').disabled=false}
});
checkAccess();
