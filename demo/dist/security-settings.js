let pendingAuthenticator=null;
async function securitySettings(){
 if(window.nvDemoOnly||!window.nvSecurity){modal('Two-factor sign-in','<p>'+t('Sign in online to manage your authenticator. Demo accounts cannot change security settings.')+'</p>');return}
 const c=await window.nvSecurity(),{data,error}=await c.auth.mfa.listFactors();if(error)throw error;
 const verified=data.totp.filter(f=>f.status==='verified');
 modal('Two-factor sign-in',`<p>${t('Use an authenticator app for an extra sign-in code. Keep access to your authenticator; contact support if you lose it.')}</p><p><strong>${t(verified.length?'Authenticator enabled':'Authenticator not enabled')}</strong></p>${verified.length?'':`<button type="button" data-security-enroll>${t('Set up authenticator')}</button>`}<p>${t('Offline access relies on this device’s saved data. Use a device screen lock and turn off trusted offline access on shared devices.')}</p>`);
}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-security-enroll]');if(!b||b.disabled)return;b.disabled=true;try{
 const c=await window.nvSecurity();if(pendingAuthenticator)await c.auth.mfa.unenroll({factorId:pendingAuthenticator});
 const {data,error}=await c.auth.mfa.enroll({factorType:'totp',friendlyName:'NovaTek '+new Date().toISOString()});if(error)throw error;pendingAuthenticator=data.id;
 modal('Set up authenticator',`<p>${t('Scan this QR code in your authenticator app, then enter its six-digit code. Never share the QR code or setup key.')}</p><img id="authenticator-qr" width="220" height="220" alt="Authenticator setup QR code"><details><summary>${t('Manual setup key')}</summary><code>${esc(data.totp.secret)}</code></details>${field('Authentication code','code','','text','required pattern="[0-9]{6}" inputmode="numeric" autocomplete="one-time-code"')}<p id="mfa-feedback" role="alert"></p>`,async f=>{const button=document.querySelector('#modal button[type=submit]');button.disabled=true;try{const result=await c.auth.mfa.challengeAndVerify({factorId:pendingAuthenticator,code:String(f.get('code'))});if(result.error)throw result.error;pendingAuthenticator=null;window.nvDisableTrustedOffline?.();await securitySettings();toast(t('Authenticator enabled'))}catch(err){document.getElementById('mfa-feedback').textContent=t(err.message);button.disabled=false}},'Verify and enable');
 // Render SVG as an image, never as executable HTML.
 document.getElementById('authenticator-qr').src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(data.totp.qr_code.replace(/^data:image\/svg\+xml;utf-8,/,''));
 }catch(err){toast(t(err.message));if(b.isConnected)b.disabled=false}});
