import {authenticatedUser,authenticationAssurance} from './auth.js';
export const securityHeaders={
 'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY',
 'Referrer-Policy':'strict-origin-when-cross-origin',
 'Permissions-Policy':'camera=(self), microphone=(), geolocation=(), payment=(self)',
 'Content-Security-Policy':"object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
 'Content-Security-Policy-Report-Only':"default-src 'self'; script-src 'self' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' https://fonts.gstatic.com; connect-src 'self' https://*.supabase.co; frame-src https://checkout.stripe.com https://billing.stripe.com; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'"
};
export function secureResponse(response,request){
 const headers=new Headers(response.headers);
 for(const [k,v] of Object.entries(securityHeaders))if(!headers.has(k))headers.set(k,v);
 if(new URL(request.url).protocol==='https:')headers.set('Strict-Transport-Security','max-age=31536000');
 if(new URL(request.url).pathname.startsWith('/api/'))headers.set('Cache-Control','no-store');
 return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}
export async function readBoundedText(request,limit){
 if(Number(request.headers.get('Content-Length'))>limit)throw Object.assign(Error('Request too large.'),{status:413});
 const reader=request.body?.getReader();if(!reader)return '';let size=0;const parts=[];
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();throw Object.assign(Error('Request too large.'),{status:413})}parts.push(value)}}finally{reader.releaseLock()}
 const bytes=new Uint8Array(size);let at=0;for(const p of parts){bytes.set(p,at);at+=p.length}return new TextDecoder().decode(bytes);
}
const reply=(error,status,code)=>new Response(JSON.stringify({error,code}),{status,headers:{'Content-Type':'application/json'}});
// Stronger verification for administration and bulk exports; ordinary read access and
// authenticator enrollment remain available so an unenrolled owner is not locked out.
export async function administrativeGuard(request,env){
 const path=new URL(request.url).pathname;
 if(!['POST','PUT','PATCH','DELETE'].includes(request.method))return null;
 if(!['/api/hosting-recovery','/api/team/seats','/api/branches','/api/people'].includes(path))return null;
 if(['/api/branches','/api/people'].includes(path)){
  let body;try{body=await request.clone().json()}catch{return null}
  const protectedActions=path==='/api/branches'?['grant.save','branch.setup','migration.assign','master.import']:['employee.save','hierarchy.save','leave.review','time.review','clock.adjust','clock.review'];
  if(!protectedActions.includes(body.action))return null;
 }
 const user=await authenticatedUser(request,env);if(!user)return reply('Sign in to continue.',401,'sign_in_required');
 if(authenticationAssurance(request)!=='aal2')return reply('Enable two-factor sign-in in Settings, then sign in with your authenticator to make this administrative change.',403,'mfa_required');
 return null;
}
export async function recordSecurityEvent(env,request,response,user){
 const path=new URL(request.url).pathname;
 if(!env.DB||!path.startsWith('/api/')||!user||(!['POST','PUT','PATCH','DELETE'].includes(request.method)&&response.status<400))return;
 try{
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS novatek_security_events(id TEXT PRIMARY KEY,actor TEXT NOT NULL,path TEXT NOT NULL,method TEXT NOT NULL,status INTEGER NOT NULL,created INTEGER NOT NULL)').run();
  await env.DB.prepare('INSERT INTO novatek_security_events VALUES(?,?,?,?,?,?)').bind(crypto.randomUUID(),user.id,path,request.method,response.status,Date.now()).run();
  await env.DB.prepare('DELETE FROM novatek_security_events WHERE created<? OR id IN (SELECT id FROM novatek_security_events ORDER BY created DESC LIMIT -1 OFFSET 10000)').bind(Date.now()-30*86400000).run();
 }catch{console.error('Security event recording unavailable')}
}
