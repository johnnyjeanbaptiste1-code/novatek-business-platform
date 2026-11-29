import {createClient} from '@supabase/supabase-js';
import {clearAccountDevice,confirmDeviceSignOut} from '../dist/device-privacy.js';
let client,config;
// Share only short-lived PKCE verifiers across tabs so emailed links can open in a new tab.
// Access/refresh tokens remain in sessionStorage, never in the workspace cache.
const authStorage={getItem:key=>(key.endsWith('-code-verifier')?localStorage:sessionStorage).getItem(key),setItem:(key,value)=>(key.endsWith('-code-verifier')?localStorage:sessionStorage).setItem(key,value),removeItem:key=>(key.endsWith('-code-verifier')?localStorage:sessionStorage).removeItem(key)};

export async function configuration(){if(!config){const r=await fetch('/api/auth/config',{cache:'no-store'});if(!r.ok)throw new Error('Account service is unavailable. Please retry when online.');config=await r.json();localStorage.setItem('novatek-auth-mode',config.enabled?'account':'preview')}return config}
export async function authClient(){const c=await configuration();if(!c.configured)throw new Error('Account registration is not connected yet. You can preview business setup below.');return client??=createClient(c.url,c.key,{auth:{flowType:'pkce',storage:authStorage,storageKey:'novatek-auth-session',persistSession:true,detectSessionInUrl:true,autoRefreshToken:true}})}
export async function authHeaders(){const c=await authClient();const {data,error}=await c.auth.getSession();if(error||!data.session)throw new Error('Sign in again to synchronize.');return {Authorization:'Bearer '+data.session.access_token}}
export async function profileRequest(profile){const r=await fetch('/api/auth/profile',{method:profile?'PUT':'GET',cache:'no-store',headers:{...await authHeaders(),...(profile?{'Content-Type':'application/json'}:{})},body:profile?JSON.stringify(profile):undefined});const data=await r.json();if(!r.ok)throw new Error(data.error||'Unable to load business profile.');return data}
export async function signOut(){let userId;try{userId=JSON.parse(sessionStorage.getItem('novatek-auth-session'))?.user?.id}catch{}if(!confirmDeviceSignOut(localStorage,userId))return;try{const c=await authClient();await c.auth.signOut({scope:'local'})}finally{clearAccountDevice(localStorage,sessionStorage,userId);location.replace('/auth.html')}}
export const callback=()=>location.origin+'/auth.html';
