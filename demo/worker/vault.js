// Shared AES-GCM encryption for files kept in Cloudflare storage (CASE_VAULT_KEY).
export const vaultReady=env=>!!(env.DB&&env.CASE_FILES&&/^[a-f0-9]{64}$/i.test(env.CASE_VAULT_KEY||''));
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status})};
const enc=new TextEncoder(),dec=new TextDecoder();
export const to64=b=>{let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s)};
export const from64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function key(env){return crypto.subtle.importKey('raw',Uint8Array.from(env.CASE_VAULT_KEY.match(/../g),x=>parseInt(x,16)),{name:'AES-GCM'},false,['encrypt','decrypt'])}
export async function seal(env,value,context){const iv=crypto.getRandomValues(new Uint8Array(12)),cipher=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(context)},await key(env),enc.encode(JSON.stringify(value))));return JSON.stringify({v:1,iv:to64(iv),cipher:to64(cipher)})}
export async function unseal(env,value,context){const envelope=JSON.parse(value);if(envelope.v!==1)fail('Unsupported encrypted file.');return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:from64(envelope.iv),additionalData:enc.encode(context)},await key(env),from64(envelope.cipher))))}
