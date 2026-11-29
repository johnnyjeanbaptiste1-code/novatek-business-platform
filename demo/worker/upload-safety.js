// This is active-content screening, NOT antivirus certification. A private scanner
// binding can add a full verdict without sending customer files to a public service.
export async function screenUpload(env,bytes,mime,{fillable=false}={}){
 const text=new TextDecoder('latin1').decode(bytes);
 if(text.includes('EICAR-STANDARD-ANTIVIRUS-TEST-FILE'))throw Object.assign(Error('This file was blocked by the safety check.'),{status:422});
 if(mime==='application/pdf'){
  const names=text.replace(/#([a-f0-9]{2})/gi,(_,v)=>String.fromCharCode(parseInt(v,16)));
  if((fillable?/\/(?:Launch|EmbeddedFile|RichMedia)\b/i:/\/(?:JavaScript|JS|Launch|EmbeddedFile|RichMedia|SubmitForm|ImportData)\b/i).test(names))throw Object.assign(Error('This PDF contains active content or embedded files. Upload a clean PDF or image instead.'),{status:422});
 }
 if(env.UPLOAD_SCANNER){
  let response;try{response=await env.UPLOAD_SCANNER.fetch('https://scanner.internal/scan',{method:'POST',headers:{'Content-Type':mime},body:bytes,signal:AbortSignal.timeout(15000)})}catch{throw Object.assign(Error('File screening is unavailable. The file was not saved; please retry later.'),{status:503})}
  let verdict;try{verdict=await response.json()}catch{}
  if(!response.ok||verdict?.clean!==true)throw Object.assign(Error('The file did not pass screening and was not saved.'),{status:422});
 }else if(env.REQUIRE_UPLOAD_SCANNER==='true')throw Object.assign(Error('Private file screening is not connected. No file was saved.'),{status:503});
}
