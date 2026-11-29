import {authenticatedUser,accountEntitlement} from './auth.js';
import {effectiveAccess} from './team-directory.js';
import {environmentSubscription} from './subscriptions.js';
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
export async function seatSchema(db){
 await db.prepare(`CREATE TABLE IF NOT EXISTS novatek_seat_reservations (
 id TEXT PRIMARY KEY, owner_id TEXT NOT NULL, email TEXT NOT NULL,
 expires INTEGER NOT NULL, revoked INTEGER NOT NULL DEFAULT 0,
 created INTEGER NOT NULL)`).run();
 await db.prepare('CREATE TABLE IF NOT EXISTS novatek_viewer_invites (seat_id TEXT PRIMARY KEY, token_hash TEXT UNIQUE NOT NULL, accepted_user TEXT, accepted_at INTEGER)').run();
 await db.prepare('CREATE INDEX IF NOT EXISTS novatek_seat_owner ON novatek_seat_reservations(owner_id,revoked,expires)').run();
}
export async function seatSummary(db,ownerId,limit,now=Date.now()){
 await seatSchema(db);
 const row=await db.prepare(`SELECT COUNT(*) AS count, json_group_array(json_object('id',id,'email',email,'expires',expires,'accepted',(SELECT accepted_user IS NOT NULL FROM novatek_viewer_invites WHERE seat_id=id),'member',(SELECT accepted_user FROM novatek_viewer_invites WHERE seat_id=id))) AS reservations FROM novatek_seat_reservations WHERE owner_id=? AND revoked=0 AND (expires>? OR EXISTS(SELECT 1 FROM novatek_viewer_invites WHERE seat_id=novatek_seat_reservations.id AND accepted_user IS NOT NULL))`).bind(ownerId,now).first();
 const used=1+Number(row.count);
 await db.prepare('CREATE TABLE IF NOT EXISTS novatek_branch_store (owner TEXT PRIMARY KEY, revision INTEGER NOT NULL, data TEXT NOT NULL)').run();
 await db.prepare('CREATE TABLE IF NOT EXISTS novatek_vendor_permissions (owner TEXT NOT NULL, member TEXT NOT NULL, role TEXT NOT NULL, history TEXT NOT NULL, PRIMARY KEY(owner,member))').run();
 const stored=await db.prepare('SELECT data FROM novatek_branch_store WHERE owner=?').bind(ownerId).first();
 const branches=stored?JSON.parse(stored.data):{};
 const reservations=JSON.parse(row.reservations);
 for(const r of reservations)if(r.accepted){const vendor=await db.prepare('SELECT role FROM novatek_vendor_permissions WHERE owner=? AND member=?').bind(ownerId,r.member).first();r.access=effectiveAccess(r.member,branches,vendor||{});}

 return {limit,used,remaining:limit===null?null:Math.max(0,limit-used),overLimit:limit!==null&&used>limit,reservations,accessEnabled:false};
}
export async function reserveSeat(db,ownerId,email,limit,now=Date.now()){
 await seatSchema(db);
 const id=crypto.randomUUID(),expires=now+7*86400000;
 // One SQL statement is the capacity decision and reservation: simultaneous requests cannot overbook.
 const result=await db.prepare(`INSERT INTO novatek_seat_reservations (id,owner_id,email,expires,created)
 SELECT ?,?,?,?,? WHERE NOT EXISTS (
 SELECT 1 FROM novatek_seat_reservations WHERE owner_id=? AND email=? AND revoked=0 AND (expires>? OR EXISTS(SELECT 1 FROM novatek_viewer_invites WHERE seat_id=novatek_seat_reservations.id AND accepted_user IS NOT NULL)))
 AND (? IS NULL OR 1+(SELECT COUNT(*) FROM novatek_seat_reservations WHERE owner_id=? AND revoked=0 AND (expires>? OR EXISTS(SELECT 1 FROM novatek_viewer_invites WHERE seat_id=novatek_seat_reservations.id AND accepted_user IS NOT NULL)))<?)`)
 .bind(id,ownerId,email,expires,now,ownerId,email,now,limit,ownerId,now,limit).run();
 return {created:result.meta.changes===1,summary:await seatSummary(db,ownerId,limit,now)};
}
export async function revokeSeat(db,ownerId,id){
 await seatSchema(db);
 return (await db.prepare('UPDATE novatek_seat_reservations SET revoked=1 WHERE owner_id=? AND id=? AND revoked=0').bind(ownerId,id).run()).meta.changes===1;
}
export async function teamSeats(request,env){
 if(!['GET','POST'].includes(request.method))return json({error:'Method not allowed.'},405);
 const user=await authenticatedUser(request,env);if(!user)return json({error:'Sign in and verify your email.'},401);
 if(!env.DB)return json({error:'Team storage is unavailable.'},503);
 if(request.method==='POST'&&request.headers.get('Origin')!==new URL(request.url).origin)return json({error:'Invalid origin.'},403);
 try{
 const entitlement=accountEntitlement(user,env),sub=entitlement.unlimited?null:await environmentSubscription(env,user.id);
 const limit=entitlement.unlimited?null:sub.active?sub.seats:1;
 if(request.method==='GET')return json(await seatSummary(env.DB,user.id,limit));
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'Expected JSON.'},415);
 const raw=await request.text();if(raw.length>2048)return json({error:'Request too large.'},413);
 let body;try{body=JSON.parse(raw)}catch{return json({error:'Invalid request.'},400)}
 if(body?.action==='revoke'&&typeof body.id==='string'&&body.id.length<=50){
 if(!await revokeSeat(env.DB,user.id,body.id))return json({error:'Reservation not found.'},404);
 return json(await seatSummary(env.DB,user.id,limit));
 }
 const email=typeof body?.email==='string'?body.email.trim().toLowerCase():'';
 if(body?.action!=='reserve'||email.length>254||! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email===user.email?.toLowerCase())return json({error:'Enter a different valid team email.'},400);
 const result=await reserveSeat(env.DB,user.id,email,limit);
 if(!result.created)return json({error:'This email is already reserved or your seat limit has been reached. Review your team or change your plan.',...result.summary},409);
 return json(result.summary,201);
 }catch{return json({error:'Team reservations are temporarily unavailable.'},503)}
}
