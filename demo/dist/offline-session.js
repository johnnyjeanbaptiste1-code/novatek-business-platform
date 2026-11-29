// Local continuity only. This record never authorizes a server request.
export const offlineKey='novatek-offline-session-v1';
export function rememberOfflineSession(storage,user,profile,now=Date.now()){
 storage.setItem(offlineKey,JSON.stringify({user:{id:user.id,email:user.email},profile,verifiedAt:now}));
}
export function readOfflineSession(storage,now=Date.now()){
 try{const saved=JSON.parse(storage.getItem(offlineKey)),session=JSON.parse(storage.getItem('novatek-auth-session'));
 if(!saved||!session?.access_token||session.user?.id!==saved.user?.id||!saved.profile||!Number.isFinite(saved.verifiedAt)||now<saved.verifiedAt||now-saved.verifiedAt>86400000)return null;
 return saved;
 }catch{return null}
}
export function clearOfflineSession(storage){storage.removeItem(offlineKey)}

// Explicitly enabled local access on a private device. Never stores credentials,
// grants cloud access, or permits a shared Viewer workspace to open offline.
export const trustedDeviceKey='novatek-trusted-offline-v1';
const trustedDuration=7*86400000;
export function rememberTrustedDevice(storage,user,profile,now=Date.now()){
 if(!user?.id||!profile?.business)throw Error('Sign in online before enabling offline reopening.');
 const fields=['business','user','industry','email','currency','timeZone','locale'];
 storage.setItem(trustedDeviceKey,JSON.stringify({version:1,user:{id:user.id,email:user.email},profile:Object.fromEntries(fields.filter(k=>typeof profile[k]==='string').map(k=>[k,profile[k]])),verifiedAt:now}));
}
export function readTrustedDevice(storage,now=Date.now()){
 try{const saved=JSON.parse(storage.getItem(trustedDeviceKey));
 if(saved?.version!==1||typeof saved.user?.id!=='string'||!saved.user.id||!saved.profile?.business||!Number.isFinite(saved.verifiedAt)||now<saved.verifiedAt||now-saved.verifiedAt>=trustedDuration)return null;
 return saved;
 }catch{return null}
}
export function clearTrustedDevice(storage){storage.removeItem(trustedDeviceKey)}
export function renewTrustedDevice(storage,user,profile,now=Date.now()){
 let previous;try{previous=JSON.parse(storage.getItem(trustedDeviceKey))}catch{}
 if(previous?.user?.id===user.id)rememberTrustedDevice(storage,user,profile,now);
 else clearTrustedDevice(storage);
}
