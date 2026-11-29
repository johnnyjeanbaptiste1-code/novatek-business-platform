import {screenUpload} from './upload-safety.js';
import {validateDocuments} from '../dist/immigration-documents-model.js';
import {authenticatedUser,accountEntitlement} from './auth.js';
import {fields,personRoles} from '../dist/immigration-model.js';
const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export const vaultReady=env=>!!(env.DB&&env.CASE_FILES&&/^[a-f0-9]{64}$/i.test(env.CASE_VAULT_KEY||''));
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status})};
const idOK=s=>/^[a-f0-9-]{36}$/i.test(s||'');
const enc=new TextEncoder(),dec=new TextDecoder();
export const to64=b=>{let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s)};
export const from64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function key(env){return crypto.subtle.importKey('raw',Uint8Array.from(env.CASE_VAULT_KEY.match(/../g),x=>parseInt(x,16)),{name:'AES-GCM'},false,['encrypt','decrypt'])}
export async function seal(env,value,context){const iv=crypto.getRandomValues(new Uint8Array(12)),cipher=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(context)},await key(env),enc.encode(JSON.stringify(value))));return JSON.stringify({v:1,iv:to64(iv),cipher:to64(cipher)})}
export async function unseal(env,value,context){const envelope=JSON.parse(value);if(envelope.v!==1)fail('Unsupported encrypted file.');return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:from64(envelope.iv),additionalData:enc.encode(context)},await key(env),from64(envelope.cipher))))}
const roles=personRoles;
export function validateCase(v){
 if(v?.format!=='novatek-immigration-case-v1'||!Array.isArray(v.people)||v.people.length>30||!Array.isArray(v.forms)||v.forms.length>8)fail('Invalid case format.');
 const formIDs=new Set();for(const f of v.forms){if(f.id&&(!idOK(f.id)||formIDs.has(f.id)))fail('Invalid form reference.');if(f.id)formIDs.add(f.id);}
 const seen=new Set();for(const p of v.people){if(!idOK(p.id)||seen.has(p.id)||!roles.includes(p.role)||!p.values||typeof p.values!=='object'||Array.isArray(p.values))fail('Invalid person.');seen.add(p.id);for(const[k,x]of Object.entries(p.values))if(!fields.some(f=>f[0]===k)||typeof x!=='string'||x.length>180)fail('Invalid person detail.');}
 for(const p of v.people)if(p.relatedTo&&(!seen.has(p.relatedTo)||p.relatedTo===p.id))fail('Invalid relationship.');
 for(const f of v.forms){if(typeof f.name!=='string'||f.name.length>160||typeof f.pdf!=='string'||f.pdf.length>2800000||!/^JVBERi/.test(f.pdf)||!f.mapping||typeof f.mapping!=='object'||Array.isArray(f.mapping))fail('Save supports PDF forms up to 2 MB each.');const b=from64(f.pdf);if(b.length>2*1024*1024||dec.decode(b.slice(0,5))!=='%PDF-')fail('Invalid PDF.');for(const[n,m]of Object.entries(f.mapping)){if(n.length>300||typeof m!=='string'||m.length>100||m&&(!seen.has(m.split(':')[0])||!fields.some(x=>x[0]===m.split(':')[1])))fail('Invalid field mapping.');}}
 let documents;try{documents=validateDocuments(v.documents||[],v.people,v.forms)}catch(e){fail(e.message)}
 return {format:v.format,documents,people:v.people.map(p=>({id:p.id,role:p.role,values:p.values,relatedTo:p.relatedTo||'',relationship:String(p.relationship||'Not specified').slice(0,50),reviewed:false})),forms:v.forms.map(f=>({...(f.id?{id:f.id}:{}),name:f.name,pdf:f.pdf,mapping:f.mapping,source:String(f.source||'Saved case').slice(0,250),retrieved:String(f.retrieved||'').slice(0,60)}))};
}
async function boundedBody(request){if(Number(request.headers.get('Content-Length')||0)>11*1024*1024)fail('Case exceeds the 10 MB save limit.',413);const reader=request.body?.getReader();if(!reader)fail('Request is empty.');let size=0,chunks=[];while(true){const{done,value}=await reader.read();if(done)break;size+=value.length;if(size>11*1024*1024){await reader.cancel();fail('Case exceeds the 10 MB save limit.',413)}chunks.push(value)}const bytes=new Uint8Array(size);let at=0;for(const c of chunks){bytes.set(c,at);at+=c.length}try{return JSON.parse(dec.decode(bytes))}catch{fail('Invalid request.')}}
export async function privateCasesEndpoint(request,env){
 const user=await authenticatedUser(request,env);if(!user)return json({error:'Sign in to open private cases.'},401);
 const url=new URL(request.url),owner=user.id;if(url.searchParams.has('owner')&&url.searchParams.get('owner')!==owner)return json({error:'Case access denied.'},403);
 if(!vaultReady(env))return json({error:'Private case storage is not connected. Your session is unchanged.'},503);
 if(!['GET','POST'].includes(request.method))return json({error:'Method not allowed.'},405);
 if(request.method==='POST'&&(request.headers.get('Origin')!==url.origin||!request.headers.get('Content-Type')?.includes('application/json')))return json({error:'Invalid request origin or format.'},403);
 const db=env.DB,limit=accountEntitlement(user,env).unlimited?{cases:30,bytes:100*1024*1024}:{cases:3,bytes:10*1024*1024};let lock='';
 try{
  if(request.method==='GET'){
   const id=url.searchParams.get('id');if(id){if(!idOK(id))fail('Case not found.',404);const row=await db.prepare('SELECT * FROM novatek_private_cases WHERE id=? AND owner=?').bind(id,owner).first();if(!row||row.archived)fail('Case not found.',404);const obj=await env.CASE_FILES.get(row.object_key);if(!obj)fail('Saved file is unavailable. Contact support before replacing it.',503);return json({id,revision:row.revision,name:await unseal(env,row.label,owner+':'+id+':label'),snapshot:await unseal(env,await obj.text(),owner+':'+id),updated:row.updated});}
   const rows=(await db.prepare('SELECT * FROM novatek_private_cases WHERE owner=? ORDER BY updated DESC').bind(owner).all()).results;
   return json({cases:await Promise.all(rows.map(async r=>({id:r.id,revision:r.revision,name:await unseal(env,r.label,owner+':'+r.id+':label'),updated:r.updated,archived:!!r.archived,size:r.size}))),limit,usedBytes:rows.reduce((n,r)=>n+r.size,0),access:'Owner only. Files have no public links.'});
  }
  const body=await boundedBody(request);if(!['save','archive','restore','export'].includes(body.action))fail('Unknown case action.');
  if(body.action==='export'){
   const rows=(await db.prepare('SELECT * FROM novatek_private_cases WHERE owner=? ORDER BY id').bind(owner).all()).results,objects=[];
   if(rows.reduce((n,r)=>n+r.size,0)>20*1024*1024)fail('Export smaller groups before requesting a full vault backup.',413);
   for(const row of rows){const obj=await env.CASE_FILES.get(row.object_key);if(!obj)fail('Cannot export an incomplete vault.',503);const ciphertext=await obj.text();await unseal(env,ciphertext,owner+':'+row.id);objects.push({row,ciphertext})}
   return json({format:'novatek-encrypted-vault-v1',owner,created:new Date().toISOString(),objects,keyRequired:'CASE_VAULT_KEY must be restored separately through secure secret storage. This export contains no encryption key.'});
  }
  if(!idOK(body.id)||!Number.isSafeInteger(body.revision)||body.revision<0)fail('Invalid case reference.');
  lock=crypto.randomUUID();await db.prepare('INSERT OR IGNORE INTO novatek_private_locks(owner,token,until) VALUES (?,?,0)').bind(owner,'').run();
  const got=await db.prepare('UPDATE novatek_private_locks SET token=?,until=? WHERE owner=? AND until<?').bind(lock,Date.now()+120000,owner,Date.now()).run();if(got.meta.changes!==1){lock='';fail('Another save is in progress. Retry shortly.',409)}
  const row=await db.prepare('SELECT * FROM novatek_private_cases WHERE id=? AND owner=?').bind(body.id,owner).first();
  if((row?.revision||0)!==body.revision)fail('This case changed on another device. Open the latest version before saving.',409);
  if(body.action!=='save'){if(!row)fail('Case not found.',404);await db.prepare('UPDATE novatek_private_cases SET archived=?,revision=revision+1,updated=? WHERE id=? AND owner=? AND revision=?').bind(body.action==='archive'?1:0,new Date().toISOString(),body.id,owner,body.revision).run();return json({id:body.id,revision:body.revision+1,archived:body.action==='archive'})}
  if(row?.archived)fail('Restore the archived case before saving.',409);
  const name=String(body.name||'').trim();if(!name||name.length>100)fail('Enter a case name, up to 100 characters.');
  const snapshot=validateCase(body.snapshot);
  for(const document of snapshot.documents)await screenUpload(env,from64(document.data),document.mime);
  for(const form of snapshot.forms)await screenUpload(env,from64(form.pdf),'application/pdf',{fillable:true});
  const ciphertext=await seal(env,snapshot,owner+':'+body.id),size=enc.encode(ciphertext).length;
  const usage=await db.prepare('SELECT count(*) AS count,coalesce(sum(size),0) AS bytes FROM novatek_private_cases WHERE owner=?').bind(owner).first();
  if(size>10*1024*1024||usage.bytes-(row?.size||0)+size>limit.bytes||!row&&usage.count>=limit.cases)fail('Private case allowance reached. Export or contact support before adding more.',429);
  const objectKey='private-cases/'+owner+'/'+body.id+'/'+crypto.randomUUID(),label=await seal(env,name,owner+':'+body.id+':label'),updated=new Date().toISOString();
  await env.CASE_FILES.put(objectKey,ciphertext,{httpMetadata:{contentType:'application/octet-stream'}});
  try{const q=row?db.prepare('UPDATE novatek_private_cases SET revision=?,label=?,object_key=?,size=?,updated=? WHERE id=? AND owner=? AND revision=? AND EXISTS(SELECT 1 FROM novatek_private_locks WHERE owner=? AND token=? AND until>?)').bind(row.revision+1,label,objectKey,size,updated,body.id,owner,row.revision,owner,lock,Date.now()):db.prepare('INSERT INTO novatek_private_cases(id,owner,revision,label,object_key,size,updated,archived) SELECT ?,?,1,?,?,?,?,0 WHERE EXISTS(SELECT 1 FROM novatek_private_locks WHERE owner=? AND token=? AND until>?)').bind(body.id,owner,label,objectKey,size,updated,owner,lock,Date.now());const result=await q.run();if(result.meta.changes!==1)fail('The save conflicted. Reload the case.',409)}catch(e){await env.CASE_FILES.delete(objectKey);throw e}
  if(row)await env.CASE_FILES.delete(row.object_key).catch(()=>{});
  return json({id:body.id,revision:body.revision+1,name,updated,size});
 }catch(e){return json({error:e.status?e.message:'Private case storage is temporarily unavailable. Your session is unchanged.'},e.status||503)}finally{if(lock)await db.prepare('UPDATE novatek_private_locks SET token=?,until=0 WHERE owner=? AND token=?').bind('',owner,lock).run().catch(()=>{})}
}

