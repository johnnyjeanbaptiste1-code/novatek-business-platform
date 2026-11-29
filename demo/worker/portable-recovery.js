import {captureRecoveryBundle,recoveryHash} from './hosting-recovery.js';
import {seal,unseal,to64,from64} from './private-cases.js';
export const portableContext='novatek-portable-recovery-v1';
export async function portablePublicKey(pem){
 if(typeof pem!=='string'||pem.length>2048||!/^-----BEGIN PUBLIC KEY-----\s+[A-Za-z0-9+/=\s]+-----END PUBLIC KEY-----\s*$/.test(pem))throw Error('Use a recovery public key, never a private key.');
 const bytes=from64(pem.replace(/-----[^-]+-----/g,'').replace(/\s/g,''));
 const key=await crypto.subtle.importKey('spki',bytes,{name:'RSA-OAEP',hash:'SHA-256'},false,['encrypt']);
 if(key.algorithm.modulusLength<3072||key.algorithm.modulusLength>4096)throw Error('Use a 3072-bit or 4096-bit recovery public key.');
 const fingerprint=to64(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)));
 return {key,fingerprint};
}
export async function capturePortableRecovery(env,pem){
 const recipient=await portablePublicKey(pem); // Validate before reading business records.
 const bundle=await captureRecoveryBundle(env),raw=crypto.getRandomValues(new Uint8Array(32));
 const recoveryKey=Array.from(raw,b=>b.toString(16).padStart(2,'0')).join(''),backupEnv={CASE_VAULT_KEY:recoveryKey};
 // Only the exported copy is re-encrypted. Production objects, labels and key stay unchanged.
 for(const obj of bundle.archive.objects){
  const row=bundle.archive.database.archive.tables.find(t=>t.name===obj.table).rows.find(r=>r.id===obj.id);
  obj.ciphertext=await seal(backupEnv,await unseal(env,obj.ciphertext,obj.context),obj.context);
  row.label=await seal(backupEnv,await unseal(env,row.label,obj.context+':label'),obj.context+':label');
 }
 bundle.archive.database.digest=await recoveryHash(bundle.archive.database.archive);
 bundle.archive.external=['Recovery private key stored outside the platform','Authentication account recovery','Provider credentials and DNS','Matching application release'];
 bundle.digest=await recoveryHash(bundle.archive);
 const wrappedKey=to64(new Uint8Array(await crypto.subtle.encrypt({name:'RSA-OAEP'},recipient.key,raw)));
 const payload=await seal(backupEnv,bundle,portableContext);raw.fill(0);
 return {format:portableContext,keyFingerprint:recipient.fingerprint,wrappedKey,payload,created:new Date().toISOString()};
}
