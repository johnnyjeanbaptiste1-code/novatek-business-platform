// One cleanup path for online and offline logout. Never clear another account or demo.
export function confirmDeviceSignOut(local,userId,context=globalThis.window||{}){
 let pending=typeof context.pendingSync==='function'&&context.pendingSync();
 if(userId)for(const key of Object.keys(local)){if(!key.startsWith('novatek-account:'+userId+':'))continue;try{const value=JSON.parse(local.getItem(key));if(value?.pending||value?.queue?.length)pending=true}catch{}}
 if(!pending)return true;
 const message='Some changes have not synchronized. Signing out clears this device’s saved copy and may lose those changes. Cancel to reconnect and synchronize first. Sign out anyway?';
 return typeof context.confirm==='function'&&context.confirm(typeof context.t==='function'?context.t(message):message);
}
export function clearAccountDevice(local,session,userId){
 if(userId){const prefix='novatek-account:'+userId+':';for(const key of Object.keys(local))if(key.startsWith(prefix))local.removeItem(key)}
 for(const key of ['novatek-auth-session','novatek-offline-session-v1','novatek-business-draft'])session.removeItem(key);
 local.removeItem('novatek-trusted-offline-v1');
 local.setItem('novatek-device-signout',JSON.stringify({userId,at:Date.now()}));
}
export function installDevicePrivacy(userId,signOut){
 if(typeof window.addEventListener!=='function')return;
 window.addEventListener('storage',event=>{if(event.key!=='novatek-device-signout')return;try{if(JSON.parse(event.newValue)?.userId===userId){sessionStorage.removeItem('novatek-auth-session');sessionStorage.removeItem('novatek-offline-session-v1');location.replace('/auth.html')}}catch{}});
 // Explicit sign-out is destructive to unsynced local work, so it remains user initiated.
 // An inactivity screen conceals records without deleting pending offline changes.
 let last=Date.now(),overlay=null;
 const activity=()=>{if(!overlay)last=Date.now()};
 for(const event of ['pointerdown','keydown','touchstart'])window.addEventListener(event,activity,{passive:true});
 setInterval(()=>{if(overlay||Date.now()-last<15*60*1000)return;
  overlay=document.createElement('dialog');overlay.style.cssText='max-width:440px;padding:28px;border:0;border-radius:16px;box-shadow:0 0 0 100vmax #eef2f6';
  const heading=document.createElement('h2');heading.textContent='Workspace paused';
  const detail=document.createElement('p');detail.textContent='Your work is preserved. Use your device screen lock when stepping away.';
  const resume=document.createElement('button');resume.textContent='Resume on this device';resume.onclick=()=>{overlay.close();overlay.remove();overlay=null;last=Date.now()};
  const logout=document.createElement('button');logout.textContent='Sign out and clear this device';logout.onclick=signOut;
  overlay.append(heading,detail,resume,logout);document.body.append(overlay);overlay.showModal();
 },30000);
}
