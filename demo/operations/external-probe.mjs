// Run on a separate, always-on monitoring host. No NovaTek credentials required.
// Exit 1 must trigger the monitor provider's own alert channel.
export async function check(url,fetcher=fetch){
 const started=Date.now();
 try{const r=await fetcher(url,{redirect:'manual',signal:AbortSignal.timeout(10000),headers:{Accept:'application/json'}});const body=await r.json();return {healthy:r.status===200&&body.status==='ok',httpStatus:r.status,latencyMs:Date.now()-started}}catch{return {healthy:false,httpStatus:null,latencyMs:Date.now()-started}}
}
if(process.argv[1]&&new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/,'$1').replaceAll('%20',' ')===process.argv[1].replaceAll('\\','/')){
 const result=await check('https://demo.novatekbusinesssolutions.com/api/health');console.log(JSON.stringify({checked:new Date().toISOString(),...result}));process.exitCode=result.healthy?0:1;
}
