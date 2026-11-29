import {authenticatedUser} from './auth.js';
import {seal,unseal,vaultReady,from64,to64} from './private-cases.js';
import {screenUpload} from './upload-safety.js';
import {renamedFileName} from '../dist/file-name-model.js';
export async function portalFileList(env,owner,portal){const records=(await env.DB.prepare('SELECT id,portal,request,label,created FROM novatek_portal_files WHERE owner=?'+(portal?' AND portal=?':'')).bind(...(portal?[owner,portal]:[owner])).all()).results||[];return Promise.all(records.map(async r=>({id:r.id,portal:r.portal,request:r.request,created:r.created,name:await unseal(env,r.label,owner+':portal:'+r.id+':label')})))}
const reply=(v,s=200)=>new Response(JSON.stringify(v),{status:s,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
const fail=(m,s=400)=>{throw Object.assign(Error(m),{status:s})};
const uid=s=>/^[a-f0-9-]{36}$/i.test(s||'');
export async function portalFileSchema(db){await db.prepare('CREATE TABLE IF NOT EXISTS novatek_portal_files(id TEXT PRIMARY KEY,owner TEXT NOT NULL,portal TEXT NOT NULL,request TEXT NOT NULL UNIQUE,uploader TEXT NOT NULL,label TEXT NOT NULL,mime TEXT NOT NULL,size INTEGER NOT NULL,object_key TEXT NOT NULL,hash TEXT NOT NULL,created INTEGER NOT NULL)').run()}
async function access(db,id,user){
 const p=await db.prepare('SELECT * FROM novatek_customer_portals WHERE id=? AND revoked=0 AND expires>?').bind(id,Date.now()).first();
 if(!p||user.id!==p.owner&&String(user.email).toLowerCase()!==p.recipient)fail('Portal unavailable for this account.',404);
 const ws=await db.prepare('SELECT data,revision FROM novatek_workspace WHERE id=?').bind('user:'+p.owner).first(),c=ws&&JSON.parse(ws.data).contacts?.find(c=>c.id===p.contact&&!c.deletedAt);
 if(!c||String(c.email||'').trim().toLowerCase()!==p.recipient)fail('Portal unavailable.',404);
 return {...p,workspaceRevision:ws.revision};
}
export async function portalFilesEndpoint(request,env){
 const user=await authenticatedUser(request,env);if(!user)return reply({error:'Sign in with a verified account.'},401);
 if(!vaultReady(env))return reply({error:'Private uploads are unavailable.'},503);
 const url=new URL(request.url);if(!['GET','POST'].includes(request.method))return reply({error:'Method not allowed.'},405);
 if(request.method==='POST'&&(request.headers.get('Origin')!==url.origin||!request.headers.get('Content-Type')?.includes('application/json')))return reply({error:'Invalid origin or format.'},403);
 try{
  const db=env.DB;await portalFileSchema(db);
  if(request.method==='GET'){
   const id=url.searchParams.get('id');if(!uid(id))fail('File unavailable.',404);
   const row=await db.prepare('SELECT * FROM novatek_portal_files WHERE id=?').bind(id).first();if(!row)fail('File unavailable.',404);await access(db,row.portal,user);
   const obj=await env.CASE_FILES.get(row.object_key);if(!obj)fail('File temporarily unavailable.',503);
   const file=await unseal(env,await obj.text(),row.owner+':portal:'+row.id);file.name=await unseal(env,row.label,row.owner+':portal:'+row.id+':label');
   return new Response(from64(file.data),{headers:{'Content-Type':'application/octet-stream','Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(file.name),'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"sandbox; default-src 'none'"}});
  }
  const reader=request.body?.getReader();if(!reader)fail('Choose a file.');let size=0,parts=[];while(true){const r=await reader.read();if(r.done)break;size+=r.value.length;if(size>2900000){await reader.cancel();fail('Choose a PDF, PNG or JPEG under 2 MB.',413)}parts.push(r.value)}const bytes=new Uint8Array(size);let pos=0;for(const p of parts){bytes.set(p,pos);pos+=p.length}let b;try{b=JSON.parse(new TextDecoder().decode(bytes))}catch{fail('Invalid upload.')}
  if(['rename','delete'].includes(b.action)){
   if(!uid(b.id))fail('File unavailable.',404);const row=await db.prepare('SELECT * FROM novatek_portal_files WHERE id=?').bind(b.id).first();if(!row)fail('File unavailable.',404);
   const portal=await access(db,row.portal,user);if(user.id!==row.owner&&user.id!==row.uploader)fail('Only the uploader or business owner can manage this file.',403);
   if(b.action==='rename'){let name;try{name=renamedFileName(b.name,await unseal(env,row.label,row.owner+':portal:'+row.id+':label'))}catch(e){fail(e.message)}const label=await seal(env,name,row.owner+':portal:'+row.id+':label');const result=await db.prepare('UPDATE novatek_portal_files SET label=? WHERE id=? AND label=?').bind(label,row.id,row.label).run();if(result.meta.changes!==1)fail('File changed. Refresh and try again.',409);return reply({renamed:true,id:row.id,name});}
   if(b.confirm!==true)fail('Confirm deletion of this file.');
   await env.CASE_FILES.delete(row.object_key);
   await db.batch([db.prepare('DELETE FROM novatek_portal_files WHERE id=? AND owner=?').bind(row.id,row.owner),db.prepare("UPDATE novatek_document_requests SET status='Requested',updated=? WHERE id=? AND owner=? AND status='Uploaded' AND NOT EXISTS(SELECT 1 FROM novatek_portal_files WHERE request=novatek_document_requests.id)").bind(Date.now(),row.request,row.owner)]);
   return reply({deleted:true,id:row.id});
  }
  if(!uid(b.id)||!uid(b.portal)||!uid(b.request)||b.reviewed!==true)fail('Review the selected file before uploading.');
  const p=await access(db,b.portal,user);if(user.id===p.owner)fail('Only the customer can submit requested files.',403);
  const req=await db.prepare('SELECT * FROM novatek_document_requests WHERE id=? AND owner=? AND portal=?').bind(b.request,p.owner,p.id).first();if(!req)fail('Document request unavailable.',404);
  if(typeof b.data!=='string'||b.data.length>2800000||!/^[A-Za-z0-9+/]*={0,2}$/.test(b.data))fail('Invalid file.');
  const data=from64(b.data),name=String(b.name||'').replace(/[\x00-\x1f\\/]/g,'_').trim();if(!name||name.length>160||!data.length||data.length>2097152)fail('Choose a PDF, PNG or JPEG under 2 MB.');
  const pdf=new TextDecoder().decode(data.slice(0,5))==='%PDF-',png=[137,80,78,71,13,10,26,10].every((x,i)=>data[i]===x),jpg=data[0]===255&&data[1]===216&&data[2]===255;
  if(!pdf&&!png&&!jpg||pdf&&!/\.pdf$/i.test(name)||png&&!/\.png$/i.test(name)||jpg&&!/\.jpe?g$/i.test(name))fail('Choose a PDF, PNG or JPEG under 2 MB.');
  await screenUpload(env,data,pdf?'application/pdf':png?'image/png':'image/jpeg');
  const hash=to64(new Uint8Array(await crypto.subtle.digest('SHA-256',data))),prior=await db.prepare('SELECT id,owner,portal,request,uploader,hash FROM novatek_portal_files WHERE id=? OR request=?').bind(b.id,b.request).first();
  if(prior){if(prior.owner===p.owner&&prior.portal===p.id&&prior.request===b.request&&prior.uploader===user.id&&prior.hash===hash){await db.prepare("UPDATE novatek_document_requests SET status='Uploaded',updated=? WHERE id=? AND owner=? AND status IN ('Requested','Customer notified')").bind(Date.now(),b.request,p.owner).run();return reply({uploaded:true,id:prior.id});}fail('A file was already submitted. Ask for another document request.',409)}
  if(!['Requested','Customer notified'].includes(req.status))fail('Document request is already complete.',409);
  const encrypted=await seal(env,{name,data:b.data},p.owner+':portal:'+b.id),storedSize=new TextEncoder().encode(encrypted).length,key='portal-files/'+p.owner+'/'+crypto.randomUUID(),label=await seal(env,name,p.owner+':portal:'+b.id+':label');
  await env.CASE_FILES.put(key,encrypted,{httpMetadata:{contentType:'application/octet-stream'}});
  try{
   const saved=await db.prepare('INSERT INTO novatek_portal_files(id,owner,portal,request,uploader,label,mime,size,object_key,hash,created) SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE (SELECT count(*) FROM novatek_portal_files WHERE owner=?)<10 AND (SELECT coalesce(sum(size),0) FROM novatek_portal_files WHERE owner=?)+?<=20971520 AND EXISTS(SELECT 1 FROM novatek_customer_portals WHERE id=? AND revoked=0 AND expires>?) AND EXISTS(SELECT 1 FROM novatek_workspace WHERE id=? AND revision=?) AND EXISTS(SELECT 1 FROM novatek_document_requests WHERE id=? AND status IN (\'Requested\',\'Customer notified\'))').bind(b.id,p.owner,p.id,b.request,user.id,label,pdf?'application/pdf':png?'image/png':'image/jpeg',storedSize,key,hash,Date.now(),p.owner,p.owner,storedSize,p.id,Date.now(),'user:'+p.owner,p.workspaceRevision,b.request).run();
   if(saved.meta.changes!==1)fail('Upload limit reached or request changed. Refresh and contact the business.',409);
  }catch(e){await env.CASE_FILES.delete(key);throw e}
  await db.prepare("UPDATE novatek_document_requests SET status='Uploaded',updated=? WHERE id=? AND owner=? AND status IN ('Requested','Customer notified')").bind(Date.now(),b.request,p.owner).run();
  return reply({uploaded:true,id:b.id});
 }catch(e){return reply({error:e.status?e.message:'Private upload could not be completed. Refresh before retrying.'},e.status||503)}
}

