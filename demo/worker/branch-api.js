import {synchronizeMasters} from './branch-sync.js';
import {migrationCandidates,migrationFingerprint,legacyProjection} from './branch-migration.js';
import {authenticatedUser} from './auth.js';
import {seatSchema} from './team-seats.js';
import {empty,apply,visible} from '../dist/branch-model.js';
const json=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
export async function branchEndpoint(request,env){
 if(!env.DB)return json({error:'Branch storage unavailable.'},503);
 const user=await authenticatedUser(request,env);if(!user)return json({error:'Sign in first.'},401);
 const url=new URL(request.url),owner=url.searchParams.get('owner')||user.id;
 if(!['GET','POST'].includes(request.method))return json({error:'Method not allowed.'},405);
 if(request.method==='POST'&&request.headers.get('Origin')!==url.origin)return json({error:'Invalid origin.'},403);
 try{
 await env.DB.prepare('CREATE TABLE IF NOT EXISTS novatek_branch_store (owner TEXT PRIMARY KEY, revision INTEGER NOT NULL, data TEXT NOT NULL)').run();
 let seat=null;if(owner!==user.id){await seatSchema(env.DB);seat=await env.DB.prepare('SELECT r.id FROM novatek_seat_reservations r JOIN novatek_viewer_invites i ON i.seat_id=r.id WHERE r.owner_id=? AND r.revoked=0 AND i.accepted_user=?').bind(owner,user.id).first();if(!seat)return json({error:'No access to this company.'},403)}
 await env.DB.prepare('INSERT OR IGNORE INTO novatek_branch_store(owner,revision,data) VALUES (?,0,?)').bind(owner,JSON.stringify(empty())).run();
 const row=await env.DB.prepare('SELECT revision,data FROM novatek_branch_store WHERE owner=?').bind(owner).first(),storedData=JSON.parse(row.data);let data=storedData;
 const grant=data.grants.find(g=>g.member===user.id),actor=owner===user.id?{id:user.id,role:'Owner'}:grant?{...grant,id:user.id}:null;
 if(!actor||actor.role==='Revoked')return json({error:'Ask the owner to assign branch access.'},403);
 // Legal entities remain the single company directory. Only safe identity fields are projected.
 await env.DB.prepare('CREATE TABLE IF NOT EXISTS novatek_vendor_store (owner TEXT PRIMARY KEY, revision INTEGER NOT NULL, data TEXT NOT NULL)').run();
 const vendors=await env.DB.prepare('SELECT data FROM novatek_vendor_store WHERE owner=?').bind(owner).first();
 data.companies=(vendors?JSON.parse(vendors.data).entities:[{id:'main',name:'Main business',currency:'USD'}]).map(({id,name,currency})=>({id,name,currency}));
 let members=[];if(actor.role==='Owner'){await seatSchema(env.DB);const team=await env.DB.prepare("SELECT json_group_array(json_object('id',i.accepted_user,'email',r.email)) AS members FROM novatek_seat_reservations r JOIN novatek_viewer_invites i ON i.seat_id=r.id WHERE r.owner_id=? AND r.revoked=0 AND i.accepted_user IS NOT NULL").bind(owner).first();members=JSON.parse(team?.members||'[]')}
 await env.DB.prepare('CREATE TABLE IF NOT EXISTS novatek_workspace (id TEXT PRIMARY KEY, revision INTEGER NOT NULL, data TEXT NOT NULL, updated_at TEXT NOT NULL)').run();const workspaceRow=await env.DB.prepare('SELECT data FROM novatek_workspace WHERE id=?').bind('user:'+owner).first(),workspace=workspaceRow?JSON.parse(workspaceRow.data):{},vendorData=vendors?JSON.parse(vendors.data):{};const candidates=actor.role==='Owner'?migrationCandidates(workspace,vendorData):[],fingerprint=await migrationFingerprint(candidates);
 data=synchronizeMasters(data,workspace,vendorData);
 const response=(d,revision,target)=>{d=synchronizeMasters(d,workspace,vendorData);const legacy=legacyProjection(workspace,vendorData,d.assignments||[]);return {data:visible({...d,journal:[...d.journal,...legacy.journal],legacyRecords:legacy.records},actor),actor,revision,target,owner,members,migration:actor.role==='Owner'?{candidates,fingerprint}:null}};
 if(request.method==='GET')return json(response(data,row.revision));
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'Expected JSON.'},415);
 const raw=await request.text();if(raw.length>50000)return json({error:'Request too large.'},413);let b;try{b=JSON.parse(raw)}catch{return json({error:'Invalid JSON.'},400)}
 const wireFingerprint=JSON.stringify({action:b.action,payload:b.payload,actor:actor.id});const replay=data.events.find(e=>e.requestId===b.requestId);if(replay?.wireFingerprint){if(replay.wireFingerprint!==wireFingerprint)return json({error:'Operation ID already used for another request.'},400);return json(response(data,row.revision,replay.target));}
 if(b.action==='migration.assign'){if(actor.role!=='Owner')return json({error:'Only the business owner can assign existing records.'},403);if(b.payload?.fingerprint!==fingerprint)return json({error:'Source records changed. Refresh the migration review.'},409);const keys=[...new Set(b.payload.keys||[])];if(!keys.length||keys.length>100)return json({error:'Select between 1 and 100 records.'},400);const records=keys.map(k=>candidates.find(r=>r.key===k));if(records.some(r=>!r))return json({error:'Source record no longer exists.'},409);b.payload={branchId:b.payload.branchId,records};}
 if(b.action==='grant.save'||b.action==='branch.setup'&&b.payload?.member){
 if(actor.role!=='Owner')return json({error:'Only the owner can assign branches.'},403);
 await seatSchema(env.DB);const accepted=await env.DB.prepare('SELECT r.id FROM novatek_seat_reservations r JOIN novatek_viewer_invites i ON i.seat_id=r.id WHERE r.owner_id=? AND r.revoked=0 AND i.accepted_user=?').bind(owner,b.payload?.member).first();if(!accepted)return json({error:'The teammate must accept a workspace invitation first.'},400);
 }
 if(b.action==='master.import'){if(actor.role!=='Owner')return json({error:'Only headquarters can import master data.'},403);const companyId=b.payload?.companyId;if(!data.companies.some(c=>c.id===companyId))return json({error:'Unknown company.'},400);await env.DB.prepare('CREATE TABLE IF NOT EXISTS novatek_workspace (id TEXT PRIMARY KEY, revision INTEGER NOT NULL, data TEXT NOT NULL, updated_at TEXT NOT NULL)').run();const ws=companyId==='main'?await env.DB.prepare('SELECT data FROM novatek_workspace WHERE id=?').bind('user:'+owner).first():null;const products=(ws?JSON.parse(ws.data).products||[]:[]).filter(x=>!x.deletedAt&&!x.launchExcluded).map(({id,name,type})=>({id,name,type}));const suppliers=(vendors?JSON.parse(vendors.data).vendors||[]:[]).filter(x=>x.entityId===companyId&&!x.deletedAt).map(({id,legalName,code})=>({id,legalName,code}));b.payload={companyId,products,suppliers};}
 const prior=data.events.find(e=>e.requestId===b.requestId);if(!prior&&row.revision!==b.revision)return json({error:'Records changed. Refresh and review before submitting again.'},409);
 let result;try{result=apply(data,b.action,b.payload||{},actor,b.requestId)}catch(e){return json({error:e.message},400)}
 if(result.replayed)return json(response(data,row.revision,result.target));
 result.data.events.at(-1).wireFingerprint=wireFingerprint;const serialized=JSON.stringify(result.data);if(serialized.length>4000000)return json({error:'Branch storage limit reached. Export records and contact support.'},413);
 const sourceGuard=true;const sql='UPDATE novatek_branch_store SET data=?,revision=revision+1 WHERE owner=? AND revision=?'+(sourceGuard?" AND COALESCE((SELECT data FROM novatek_workspace WHERE id=?),'{}')=? AND COALESCE((SELECT data FROM novatek_vendor_store WHERE owner=?),'{}')=?":'');const params=[serialized,owner,row.revision,...(sourceGuard?['user:'+owner,workspaceRow?.data||'{}',owner,vendors?.data||'{}']:[])];const write=await env.DB.prepare(sql).bind(...params).run();if(write.meta.changes!==1)return json({error:'Concurrent update. Refresh and review before retrying.'},409);
 return json(response(result.data,row.revision+1,result.target));
 }catch{return json({error:'Branch service unavailable. Refresh before retrying.'},503)}
}
