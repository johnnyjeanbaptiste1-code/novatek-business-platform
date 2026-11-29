// Minimal unauthenticated probe for an independent monitor. No records or credentials.
export async function healthEndpoint(request,env,now=Date.now()){
 const headers={'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
 if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{...headers,Allow:'GET, HEAD'}});
 let timer;
 const probe=async()=>{
  if(!env.DB)throw Error('unavailable');
  const alive=await env.DB.prepare('SELECT 1 AS ok').first();
  if(alive?.ok!==1)throw Error('unavailable');
  if(env.BACKGROUND_JOBS_ENABLED==='true'){
   const last=await env.DB.prepare("SELECT status,finished FROM novatek_job_runs WHERE kind='timer' ORDER BY started DESC LIMIT 1").first();
   if(!last||last.status!=='Completed'||!Number.isFinite(last.finished)||last.finished>now+60000||last.finished<now-15*60000)throw Error('unavailable');
  }
  // A separate public monitor reports only a boolean. It never discloses
  // recipients, business records, provider IDs, alert counts or secrets.
  if(new URL(request.url).pathname==='/api/operations-health'){
   const alert=await env.DB.prepare('SELECT id FROM novatek_operation_alerts WHERE resolved IS NULL LIMIT 1').first();
   const backup=await env.DB.prepare("SELECT checked FROM novatek_operation_evidence WHERE id='encrypted-export'").first();
   const observation=await env.DB.prepare("SELECT checked FROM novatek_operation_evidence WHERE id='operations-refresh'").first();
   if(alert||!backup||!Number.isFinite(backup.checked)||backup.checked>now+60000||backup.checked<now-86400000||!observation||!Number.isFinite(observation.checked)||observation.checked>now+60000||observation.checked<now-15*60000)throw Error('unavailable');
  }
 };
 let ready=false;
 try{await Promise.race([probe(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),3000)})]);ready=true}catch{}finally{clearTimeout(timer)}
 return new Response(request.method==='HEAD'?null:JSON.stringify({status:ready?'ok':'degraded'}),{status:ready?200:503,headers});
}
