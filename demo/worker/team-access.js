import {authenticatedUser,accountEntitlement} from './auth.js';
import {seatSchema,seatSummary} from './team-seats.js';
import {environmentSubscription} from './subscriptions.js';
const reply=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),x=>x.toString(16).padStart(2,'0')).join('');
async function capacity(env,owner){const unlimited=accountEntitlement({id:owner},env).unlimited;const sub=unlimited?null:await environmentSubscription(env,owner);return unlimited?null:sub.active?sub.seats:1}
async function capacityValid(env,owner){const limit=await capacity(env,owner);return limit===null||!(await seatSummary(env.DB,owner,limit)).overLimit}
export async function createViewerInvite(env,owner,seatId){
 await seatSchema(env.DB);
 if(!await capacityValid(env,owner))throw Error('Review your plan before inviting teammates.');
 const token=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
 const result=await env.DB.prepare(`INSERT INTO novatek_viewer_invites (seat_id,token_hash)
 SELECT id,? FROM novatek_seat_reservations WHERE id=? AND owner_id=? AND revoked=0 AND expires>?
 ON CONFLICT(seat_id) DO UPDATE SET token_hash=excluded.token_hash WHERE accepted_user IS NULL`).bind(await hash(token),seatId,owner,Date.now()).run();
 if(!result.meta.changes)throw Error('This reservation is unavailable or already accepted.');
 return token;
}
export async function acceptViewerInvite(env,user,token){
 await seatSchema(env.DB);
 if(!/^[a-f0-9]{64}$/.test(token||''))throw Error('Invitation unavailable.');
 const digest=await hash(token);
 const accepted=async()=>{const existing=await env.DB.prepare(`SELECT r.owner_id FROM novatek_seat_reservations r JOIN novatek_viewer_invites i ON i.seat_id=r.id WHERE i.token_hash=? AND i.accepted_user=? AND r.email=? AND r.revoked=0`).bind(digest,user.id,user.email.toLowerCase()).first();return existing&&await capacityValid(env,existing.owner_id)?{owner:existing.owner_id,role:'Viewer'}:null};
 // Repeating an acceptance after a lost response returns the same membership, never a new seat.
 const replay=await accepted();if(replay)return replay;
 const seat=await env.DB.prepare(`SELECT r.owner_id,r.id FROM novatek_seat_reservations r JOIN novatek_viewer_invites i ON i.seat_id=r.id WHERE i.token_hash=? AND i.accepted_user IS NULL AND r.revoked=0 AND r.expires>? AND r.email=? AND r.owner_id<>?`).bind(digest,Date.now(),user.email.toLowerCase(),user.id).first();
 if(!seat||!await capacityValid(env,seat.owner_id))throw Error('Invitation unavailable for this account or plan.');
 // A conditional update makes an invitation single-use even under simultaneous acceptance.
 const r=await env.DB.prepare(`UPDATE novatek_viewer_invites SET accepted_user=?,accepted_at=? WHERE token_hash=? AND accepted_user IS NULL AND EXISTS(SELECT 1 FROM novatek_seat_reservations WHERE id=seat_id AND revoked=0 AND expires>? AND email=?)`).bind(user.id,Date.now(),digest,Date.now(),user.email.toLowerCase()).run();
 if(!r.meta.changes){const replay=await accepted();if(replay)return replay;throw Error('Invitation unavailable.');}
 return {owner:seat.owner_id,role:'Viewer'};
}
export async function sharedViewerData(env,user,owner){
 await seatSchema(env.DB);
 const membership=await env.DB.prepare(`SELECT r.id FROM novatek_seat_reservations r JOIN novatek_viewer_invites i ON i.seat_id=r.id WHERE r.owner_id=? AND r.revoked=0 AND i.accepted_user=?`).bind(owner,user.id).first();
 if(!membership||!await capacityValid(env,owner))return null;await env.DB.prepare('CREATE TABLE IF NOT EXISTS novatek_branch_store (owner TEXT PRIMARY KEY, revision INTEGER NOT NULL, data TEXT NOT NULL)').run();const branchStore=await env.DB.prepare('SELECT data FROM novatek_branch_store WHERE owner=?').bind(owner).first();if(branchStore&&JSON.parse(branchStore.data).grants?.some(g=>g.member===user.id))return null;
 const row=await env.DB.prepare('SELECT data,updated_at FROM novatek_workspace WHERE id=?').bind('user:'+owner).first();
 const source=row?JSON.parse(row.data):{};
 // Deliberately scoped to structured CRM/catalog/document summaries; no business tax IDs,
 // messages, uploads, financial credentials, settings or role-management data.
 const fields={contacts:['id','name','company','email','phone','status'],products:['id','name','type','price','stock'],deals:['id','name','contact','value','stage'],quotes:['id','contact','date','due','status'],invoices:['id','contact','date','due','status'],projects:['id','name','contact','status','progress']};
 const data={};for(const [key,keys] of Object.entries(fields))data[key]=(Array.isArray(source[key])?source[key]:[]).map(r=>Object.fromEntries(keys.filter(k=>['string','number','boolean'].includes(typeof r[k])).map(k=>[k,r[k]])));
 return {role:'Viewer',business:typeof source.business==='string'?source.business:'Shared business',updatedAt:row?.updated_at||null,data};
}
export async function teamAccess(request,env){
 if(!env.DB)return reply({error:'Team storage is unavailable.'},503);
 const user=await authenticatedUser(request,env);if(!user)return reply({error:'Sign in with the invited email and verify it first.'},401);
 const url=new URL(request.url);
 try{
 if(url.pathname==='/api/team/shared'&&request.method==='GET'){
 const result=await sharedViewerData(env,user,url.searchParams.get('owner')||'');return result?reply(result):reply({error:'Shared access is unavailable or has been revoked.'},403);
 }
 if(url.pathname!=='/api/team/invitation'||request.method!=='POST')return reply({error:'Method not allowed.'},405);
 if(request.headers.get('Origin')!==url.origin)return reply({error:'Invalid origin.'},403);
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))return reply({error:'Expected JSON.'},415);
 const raw=await request.text();if(raw.length>2048)return reply({error:'Request too large.'},413);
 let b;try{b=JSON.parse(raw)}catch{return reply({error:'Invalid request.'},400)}
 if(b?.action==='accept')return reply(await acceptViewerInvite(env,user,b.token));
 if(b?.action==='create'&&typeof b.seatId==='string'&&b.seatId.length<=50){const token=await createViewerInvite(env,user.id,b.seatId);return reply({url:url.origin+'/team-access.html#'+token,role:'Viewer'});}
 return reply({error:'Invalid request.'},400);
 }catch(error){return reply({error:error.message.startsWith('Invitation')||error.message.startsWith('This reservation')||error.message.startsWith('Review your plan')?error.message:'Shared workspace is temporarily unavailable.'},409)}
}
