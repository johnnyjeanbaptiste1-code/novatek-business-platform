import {branchEndpoint} from './branch-api.js';
import {empty,visible,apply} from '../dist/people-model.js';
const json=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
export async function peopleEndpoint(request,env){
 const url=new URL(request.url);if(!['GET','POST'].includes(request.method))return json({error:'Method not allowed.'},405);
 if(request.method==='POST'&&request.headers.get('Origin')!==url.origin)return json({error:'Invalid origin.'},403);
 try{
  const contextUrl=new URL(url);contextUrl.pathname='/api/branches';const response=await branchEndpoint(new Request(contextUrl,{headers:request.headers}),env);if(!response.ok)return response;
  const ctx=await response.json(),{actor,owner}=ctx,branches=ctx.data.branches;
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS novatek_people_store (owner TEXT PRIMARY KEY,revision INTEGER NOT NULL,data TEXT NOT NULL)').run();
  await env.DB.prepare('INSERT OR IGNORE INTO novatek_people_store(owner,revision,data) VALUES (?,0,?)').bind(owner,JSON.stringify(empty())).run();
  const row=await env.DB.prepare('SELECT revision,data FROM novatek_people_store WHERE owner=?').bind(owner).first(),data=JSON.parse(row.data);
  const output=(d,revision,target)=>({serverNow:new Date().toISOString(),data:visible(d,actor),revision,target,actor,owner,branches,companies:ctx.data.companies,members:ctx.members});
  if(request.method==='GET')return json(output(data,row.revision));
  if(!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'Expected JSON.'},415);
  const raw=await request.text();if(raw.length>15000)return json({error:'Request too large.'},413);let body;try{body=JSON.parse(raw)}catch{return json({error:'Invalid JSON.'},400)}
  if(!data.events.some(e=>e.requestId===body.requestId)&&body.revision!==row.revision)return json({error:'People records changed. Refresh before saving again.'},409);
  let result;try{result=apply(data,body.action,body.payload||{},actor,branches,ctx.members||[],body.requestId)}catch(e){return json({error:e.message},400)}
  if(result.replayed)return json(output(data,row.revision,result.target));const serialized=JSON.stringify(result.data);if(serialized.length>3000000)return json({error:'People storage limit reached.'},413);
  const write=await env.DB.prepare('UPDATE novatek_people_store SET data=?,revision=revision+1 WHERE owner=? AND revision=? AND (SELECT revision FROM novatek_branch_store WHERE owner=?)=?').bind(serialized,owner,row.revision,owner,ctx.revision).run();
  if(write.meta.changes!==1)return json({error:'People or branch access changed. Refresh before saving again.'},409);return json(output(result.data,row.revision+1,result.target));
 }catch{return json({error:'People service unavailable. Reconnect and refresh.'},503)}
}
