import {verifySignature,hash,pairingCode,invoiceSummary,schema} from './voice-core.mjs';
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
const fail=(message,status)=>reply({error:message},status);
const calls = new Set(['begin_account_access','account_access_status','get_subscription_status','get_invoice_status','get_payment_status','create_support_request','list_support_requests']);
// Language branches share the same call-bound grant; only explicitly configured
// NovaTek agents can use it. The signed body and live Retell call are both checked.
const approvedAgent=(env,id)=>typeof id==='string' && !!id &&
  [env.RETELL_AGENT_ID,env.RETELL_FRENCH_AGENT_ID].filter(Boolean).includes(id);
async function liveCall(env,id) {
  const response=await fetch('https://api.retellai.com/v2/get-call/'+encodeURIComponent(id),{headers:{Authorization:'Bearer '+env.RETELL_API_KEY},signal:AbortSignal.timeout(8000)});
  if(!response.ok)throw Error('Call verification unavailable');
  const call=await response.json();
  if(call.call_id!==id || !approvedAgent(env,call.agent_id) || call.call_type!=='phone_call' || call.direction!=='inbound' || call.to_number!==env.RETELL_INBOUND_NUMBER || call.call_status!=='ongoing') return null;
  return call;
}
async function audit(db,call,user,action) {
  await db.prepare('INSERT INTO novatek_voice_audit VALUES (?,?,?,?,?)').bind(crypto.randomUUID(),call,user||null,action,Date.now()).run();
}
export function createVoiceSupportEndpoint({authenticatedUser,authenticationAssurance,accountEntitlement,environmentSubscription}) {
return async function voiceSupportEndpoint(request,env) {
  if(env.RETELL_ACCOUNT_ACCESS_ENABLED!=='true' || !env.RETELL_API_KEY || !env.RETELL_AGENT_ID || !env.RETELL_INBOUND_NUMBER || !env.DB || env.AUTH_MODE!=='supabase')return fail('Live account access is not connected. General platform help is available.',503);
  const path=new URL(request.url).pathname,db=env.DB,now=Date.now();
  if(request.method!=='POST')return fail('Method not allowed.',405);
  if(!request.headers.get('Content-Type')?.includes('application/json'))return fail('Expected JSON.',415);
  const raw=await request.text();if(new TextEncoder().encode(raw).length>64000)return fail('Request too large.',413);
  let input;try{input=JSON.parse(raw)}catch{return fail('Invalid request.',400)}
  if(!input || typeof input!=='object' || Array.isArray(input))return fail('Invalid request.',400);
  for(const sql of schema)await db.prepare(sql).run();
  if(path==='/api/voice/authorize' || path==='/api/voice/revoke' || path==='/api/voice/my-requests') {
    if(request.headers.get('Origin')!==new URL(request.url).origin)return fail('Invalid origin.',403);
    const user=await authenticatedUser(request,env);if(!user)return fail('Sign in to your account.',401);
    if(path==='/api/voice/my-requests') {
      const rows=await db.prepare('SELECT id,subject,summary,status,created FROM novatek_voice_tickets WHERE user_id=? ORDER BY created DESC LIMIT 50').bind(user.id).all();
      return reply({requests:rows.results||[]});
    }
    if(path==='/api/voice/revoke') {
      await db.prepare('UPDATE novatek_voice_sessions SET revoked=1 WHERE user_id=?').bind(user.id).run();
      await audit(db,'account',user.id,'revoke');return reply({revoked:true});
    }
    if(authenticationAssurance(request)!=='aal2')return fail('Enable two-factor sign-in in Settings, then sign in with your authenticator before allowing voice access.',403);
    if(input.consent!==true || typeof input.code!=='string' || !/^[A-F0-9]{12}$/.test(input.code))return fail('Enter the twelve-character call code and approve the listed access.',400);
    const bucket=user.id+':'+Math.floor(now/600000);
    await db.prepare('DELETE FROM novatek_voice_limits WHERE expires<?').bind(now).run();
    await db.prepare('INSERT INTO novatek_voice_limits VALUES (?,1,?) ON CONFLICT(id) DO UPDATE SET count=count+1').bind(bucket,now+600000).run();
    const limit=await db.prepare('SELECT count FROM novatek_voice_limits WHERE id=?').bind(bucket).first();
    if(limit.count>10)return fail('Too many attempts. Try again in ten minutes.',429);
    const session=await db.prepare('SELECT * FROM novatek_voice_sessions WHERE code_hash=?').bind(await hash(input.code)).first();
    if(!session || session.expires<=now || session.revoked || session.user_id)return fail('This call code is invalid, expired or already used.',400);
    const call=await liveCall(env,session.call_id);if(!call)return fail('The call is no longer active.',403);
    const updated=await db.prepare('UPDATE novatek_voice_sessions SET user_id=? WHERE call_id=? AND user_id IS NULL AND revoked=0 AND expires>?').bind(user.id,session.call_id,now).run();
    if(updated.meta.changes!==1)return fail('Call access could not be approved.',409);
    await audit(db,session.call_id,user.id,'authorize');
    return reply({authorized:true,expiresAt:new Date(session.expires).toISOString()});
  }
  if(path!=='/api/voice/retell')return fail('Not found.',404);
  if(!await verifySignature(raw,request.headers.get('X-Retell-Signature'),env.RETELL_API_KEY,now))return fail('Unauthorized.',401);
  if(!calls.has(input.name) || !/^call_[a-zA-Z0-9_-]{1,100}$/.test(input.call?.call_id || '') || !approvedAgent(env,input.call.agent_id))return fail('Unsupported request.',400);
  const call=await liveCall(env,input.call.call_id);if(!call)return fail('This call is not authorized.',403);
  const id=call.call_id,args=input.args||{};
  if(input.name==='begin_account_access') {
    const existing=await db.prepare('SELECT * FROM novatek_voice_sessions WHERE call_id=?').bind(id).first();
    if(existing)return reply({status:existing.user_id&&!existing.revoked&&existing.expires>now?'authorized':'already_started',message:'If the original call code is unavailable or expired, call again. Do not ask for a password or authenticator code.'});
    const code=pairingCode();
    await db.prepare('DELETE FROM novatek_voice_sessions WHERE expires<?').bind(now-86400000).run();
    await db.prepare('DELETE FROM novatek_voice_audit WHERE created<?').bind(now-30*86400000).run();
    const inserted=await db.prepare('INSERT OR IGNORE INTO novatek_voice_sessions (call_id,code_hash,expires) VALUES (?,?,?)').bind(id,await hash(code),now+600000).run();
    if(inserted.meta.changes!==1)return reply({status:'already_started',message:'Use the original call code or start a new call.'});
    await audit(db,id,null,'begin');
    return reply({status:'verification_required',callCode:code,verificationPage:new URL('/voice-support.html',request.url).href,expiresInMinutes:10,message:'Sign in on the NovaTek website with your authenticator, enter this CALL code on the voice-support page, and approve access. Never speak your password or sign-in codes to the agent.'});
  }
  const session=await db.prepare('SELECT * FROM novatek_voice_sessions WHERE call_id=?').bind(id).first();
  const allowed=session?.user_id && !session.revoked && session.expires>now;
  if(input.name==='account_access_status')return reply({authorized:!!allowed});
  if(!allowed)return fail('Account access must be approved on the NovaTek website for this active call.',403);
  const reserved=await db.prepare('UPDATE novatek_voice_sessions SET reads=reads+1 WHERE call_id=? AND reads<30 AND revoked=0 AND expires>?').bind(id,now).run();
  if(reserved.meta.changes!==1)return fail('Call access limit reached. Use the website or request a callback.',429);
  const userId=session.user_id;
  await audit(db,id,userId,input.name);
  if(input.name==='get_subscription_status') {
    if(accountEntitlement({id:userId},env).unlimited)return reply({plan:'Owner',status:'active',subscriptionRequired:false});
    if(env.STRIPE_MODE!=='live')return reply({status:'unavailable',message:'Live subscription status is not connected.'});
    const s=await environmentSubscription(env,userId);
    return reply({status:s.status,active:s.active,plan:s.plan,interval:s.interval||null,periodEnd:s.periodEnd||null,cancelAtPeriodEnd:!!s.cancelAtPeriodEnd});
  }
  if(['get_invoice_status','get_payment_status'].includes(input.name)) {
    if(typeof args.invoice_id!=='string' || args.invoice_id.length>150)return fail('An invoice number is required.',400);
    const row=await db.prepare('SELECT data,updated_at FROM novatek_workspace WHERE id=?').bind('user:'+userId).first();
    const summary=row?invoiceSummary(JSON.parse(row.data),args.invoice_id):null;
    return summary?reply({...summary,lastSynced:row.updated_at}):fail('Invoice not found in your saved workspace.',404);
  }
  if(input.name==='list_support_requests') {
    const rows=await db.prepare('SELECT id,subject,status,created FROM novatek_voice_tickets WHERE user_id=? ORDER BY created DESC LIMIT 10').bind(userId).all();
    return reply({requests:rows.results||[],scope:'Support requests submitted through this voice connection.'});
  }
  if(args.confirmed!==true || typeof args.subject!=='string' || !args.subject.trim() || args.subject.length>120 || typeof args.summary!=='string' || !args.summary.trim() || args.summary.length>2000)return fail('Confirm a short support summary with the caller before saving.',400);
  const ticket='SUP-'+crypto.randomUUID();
  await db.prepare('INSERT OR IGNORE INTO novatek_voice_tickets VALUES (?,?,?,?,?,?,?)').bind(ticket,id,userId,args.subject.trim(),args.summary.trim(),'Open',now).run();
  const saved=await db.prepare('SELECT id,status FROM novatek_voice_tickets WHERE call_id=? AND user_id=?').bind(id,userId).first();
  return reply({...saved,saved:true,message:'Saved in your NovaTek voice support requests. No email or callback has been scheduled.'});
};
}
