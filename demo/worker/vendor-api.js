import {authenticatedUser} from './auth.js';
import {seatSchema} from './team-seats.js';
import {empty,apply,visible,roles} from '../dist/vendor-model.js';
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function vendorEndpoint(request,env){
 if(!env.DB)return json({error:'Vendor storage is unavailable.'},503);
 const user=await authenticatedUser(request,env);if(!user)return json({error:'Sign in to open Vendors.'},401);
 const url=new URL(request.url),owner=url.searchParams.get('owner')||user.id;
 if(!['GET','POST'].includes(request.method))return json({error:'Method not allowed.'},405);
 if(request.method==='POST'&&request.headers.get('Origin')!==url.origin)return json({error:'Invalid origin.'},403);
 try{
 await env.DB.prepare('CREATE TABLE IF NOT EXISTS novatek_vendor_store (owner TEXT PRIMARY KEY, revision INTEGER NOT NULL, data TEXT NOT NULL)').run();
 await env.DB.prepare('CREATE TABLE IF NOT EXISTS novatek_vendor_permissions (owner TEXT NOT NULL, member TEXT NOT NULL, role TEXT NOT NULL, history TEXT NOT NULL, PRIMARY KEY(owner,member))').run();
 let role='Owner';
 if(owner!==user.id){await env.DB.prepare('CREATE TABLE IF NOT EXISTS novatek_branch_store (owner TEXT PRIMARY KEY, revision INTEGER NOT NULL, data TEXT NOT NULL)').run();const branchStore=await env.DB.prepare('SELECT data FROM novatek_branch_store WHERE owner=?').bind(owner).first();if(branchStore&&JSON.parse(branchStore.data).grants?.some(g=>g.member===user.id))return json({error:'Use your assigned branch workspace for operational access.'},403);await seatSchema(env.DB);const seat=await env.DB.prepare('SELECT r.id FROM novatek_seat_reservations r JOIN novatek_viewer_invites i ON i.seat_id=r.id WHERE r.owner_id=? AND r.revoked=0 AND i.accepted_user=?').bind(owner,user.id).first();if(!seat)return json({error:'No vendor access to this business.'},403);role=(await env.DB.prepare('SELECT role FROM novatek_vendor_permissions WHERE owner=? AND member=?').bind(owner,user.id).first())?.role;if(!role)return json({error:'The owner must grant vendor access separately.'},403)}
 const actor={id:user.id,name:user.email,role};
 await env.DB.prepare('INSERT OR IGNORE INTO novatek_vendor_store (owner,revision,data) VALUES (?,0,?)').bind(owner,JSON.stringify(empty())).run();
 const row=await env.DB.prepare('SELECT revision,data FROM novatek_vendor_store WHERE owner=?').bind(owner).first(),data=JSON.parse(row.data);
 if(request.method==='GET')return json({revision:row.revision,data:visible(data,actor),actor,capabilities:{payments:false,privateUploads:false,ocr:false,emailParsing:false,externalAccounting:false}});
 if(!request.headers.get('Content-Type')?.includes('application/json'))return json({error:'Expected JSON.'},415);
 const raw=await request.text();if(raw.length>100000)return json({error:'Request too large.'},413);let body;try{body=JSON.parse(raw)}catch{return json({error:'Invalid JSON.'},400)}
 if(body.revision!==row.revision)return json({error:'Another teammate changed these records. Refresh before retrying.'},409);
 if(body.action==='role.assign'){
  if(owner!==user.id)return json({error:'Only the business owner can assign vendor permissions.'},403);
  const p=body.payload||{};if(!roles[p.role]||p.role==='Owner'||p.member===owner)return json({error:'Choose an existing teammate and a non-owner role.'},400);
  await seatSchema(env.DB);const seat=await env.DB.prepare('SELECT r.id FROM novatek_seat_reservations r JOIN novatek_viewer_invites i ON i.seat_id=r.id WHERE r.owner_id=? AND r.revoked=0 AND i.accepted_user=?').bind(owner,p.member).first();if(!seat)return json({error:'The teammate must first accept a workspace invitation.'},400);
  // Permission changes are explicit server-side operations, never accepted from workspace sync.
  const event=JSON.stringify({actor:user.id,member:p.member,role:p.role,at:new Date().toISOString()});await env.DB.prepare("INSERT INTO novatek_vendor_permissions(owner,member,role,history) VALUES (?,?,?,?) ON CONFLICT(owner,member) DO UPDATE SET role=excluded.role,history=json_insert(novatek_vendor_permissions.history,'$[#]',json(?))").bind(owner,p.member,p.role,'['+event+']',event).run();
  return json({ok:true});
 }
 if(body.action==='entity.update'){await env.DB.prepare('CREATE TABLE IF NOT EXISTS novatek_branch_store (owner TEXT PRIMARY KEY, revision INTEGER NOT NULL, data TEXT NOT NULL)').run();const br=await env.DB.prepare('SELECT data FROM novatek_branch_store WHERE owner=?').bind(owner).first();const current=data.entities.find(e=>e.id===body.payload?.id);if(current&&body.payload.currency&&body.payload.currency!==current.currency&&br&&JSON.parse(br.data).branches.some(b=>b.companyId===current.id))return json({error:'Base currency is locked once this business has branches.'},400);}let result;try{result=apply(data,body.action,body.payload,actor,body.entityId||'main')}catch(e){return json({error:e.message},400)}
 const stored=JSON.stringify(result.data);if(stored.length>4000000)return json({error:'Vendor storage limit reached. Export and contact support.'},413);
 const write=await env.DB.prepare('UPDATE novatek_vendor_store SET data=?,revision=revision+1 WHERE owner=? AND revision=?').bind(stored,owner,row.revision).run();if(write.meta.changes!==1)return json({error:'Another update arrived. Refresh before retrying.'},409);
 return json({revision:row.revision+1,data:visible(result.data,actor),actor,target:result.target});
 }catch{return json({error:'Vendor storage is temporarily unavailable. Retry without resubmitting payments elsewhere.'},503)}
}
