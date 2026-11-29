import test from 'node:test';
import assert from 'node:assert/strict';
import {authEndpoint} from '../worker/auth.js';
const env={AUTH_MODE:'supabase',SUPABASE_URL:'https://example.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test'};
const request=()=>new Request('https://example.test/api/auth/config');
test('OAuth buttons follow provider enablement; Yahoo requires explicit server activation',async()=>{
 const original=globalThis.fetch;
 try{
  globalThis.fetch=async()=>new Response(JSON.stringify({external:{google:true,apple:false,azure:true,facebook:true}}));
  assert.deepEqual((await(await authEndpoint(request(),env)).json()).providers,['google']);
  const enabled={...env,AUTH_PROVIDERS:'custom:yahoo,azure,facebook,untrusted'};
  assert.deepEqual((await(await authEndpoint(request(),enabled)).json()).providers,['google','custom:yahoo']);
  globalThis.fetch=async()=>new Response('Unavailable',{status:503});
  assert.deepEqual((await(await authEndpoint(request(),enabled)).json()).providers,[]);
 }finally{globalThis.fetch=original}
});
