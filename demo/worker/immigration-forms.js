import {forms} from '../dist/immigration-model.js';
const fail=(message,status=400)=>new Response(JSON.stringify({error:message}),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
export async function officialFormEndpoint(request,fetcher=fetch){
 if(request.method!=='GET')return fail('Use GET.',405);
 const code=new URL(request.url).searchParams.get('code');if(!forms.includes(code))return fail('Choose a supported form.');
 const source='https://www.uscis.gov/sites/default/files/document/forms/'+code.toLowerCase()+'.pdf';
 try{
  const r=await fetcher(source,{redirect:'manual',signal:AbortSignal.timeout(15000),headers:{Accept:'application/pdf'}});
  if(!r.ok||!r.headers.get('Content-Type')?.includes('pdf'))return fail('USCIS could not provide this PDF. Open its official form page and upload the current PDF.',502);
  const max=15*1024*1024;if(Number(r.headers.get('Content-Length'))>max)return fail('The official file exceeds 15 MB.',413);
  const reader=r.body.getReader(),chunks=[];let size=0;while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max){await reader.cancel();return fail('File too large.',413)}chunks.push(value)}
  const data=new Uint8Array(size);let at=0;for(const c of chunks){data.set(c,at);at+=c.length}if(!new TextDecoder().decode(data.slice(0,5)).startsWith('%PDF-'))return fail('USCIS did not return a PDF.',502);
  return new Response(data,{headers:{'Content-Type':'application/pdf','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-NovaTek-Source':source,'X-NovaTek-Retrieved':new Date().toISOString()}});
 }catch{return fail('USCIS retrieval is unavailable. Download from the official form page and upload it here.',502)}
}
