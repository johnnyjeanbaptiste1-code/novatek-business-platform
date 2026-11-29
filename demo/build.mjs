import './localization/build.mjs';
import './localization/nonprofit-build.mjs';
import './catalog-template-keys.mjs';
import {build} from 'esbuild';
await build({entryPoints:['./auth/client.js'],tsconfigRaw:{},bundle:true,format:'esm',outfile:'dist/auth-client.js',minify:true});
import {readdirSync,mkdirSync,cpSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
mkdirSync('dist/client',{recursive:true});mkdirSync('dist/server',{recursive:true});mkdirSync('dist/.openai',{recursive:true});
for(const entry of readdirSync('dist'))if(!['client','server','.openai'].includes(entry))cpSync('dist/'+entry,'dist/client/'+entry,{recursive:true});
let worker=readFileSync('worker/index.js','utf8');
// Serve the shell explicitly; the hosting layer serves dist/client static assets.
worker=worker.replace("if(url.pathname!=='/api/sync'){",`if(url.pathname==='/'||url.pathname==='/index.html')return new Response(${JSON.stringify(readFileSync('dist/index.html','utf8'))},{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'}});if(url.pathname!=='/api/sync'){`);
const trustHTML=readFileSync('dist/landing/trust.html','utf8');
worker=worker.replace("const url=new URL(request.url);","const url=new URL(request.url);if(['/landing/trust','/landing/trust.html','/landing/trust/'].includes(url.pathname))return new Response("+JSON.stringify(trustHTML)+",{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'}});");
const legalHTML=readFileSync('dist/landing/legal.html','utf8');
worker=worker.replace("const url=new URL(request.url);","const url=new URL(request.url);if(['/landing/legal','/landing/legal.html','/landing/legal/'].includes(url.pathname))return new Response("+JSON.stringify(legalHTML)+",{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'}});");
// Serve engagement aliases directly, avoiding static-host HTML redirects.
const engagementHTML=readFileSync('dist/landing/best-immigration-engagement.html','utf8');
const engagementText=readFileSync('dist/landing/Best-Immigration-Engagement.txt','utf8');
worker=worker.replace("const url=new URL(request.url);","const url=new URL(request.url);if(['/landing/best-immigration-engagement','/landing/best-immigration-engagement.html','/landing/best-immigration-engagement/','/landing/Best-Immigration-Engagement.txt'].includes(url.pathname)){if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405,headers:{Allow:'GET, HEAD'}});const textDownload=url.pathname.endsWith('.txt');return new Response(request.method==='HEAD'?null:textDownload?"+JSON.stringify(engagementText)+":"+JSON.stringify(engagementHTML)+",{headers:{'Content-Type':textDownload?'text/plain; charset=utf-8':'text/html; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff',...(textDownload?{'Content-Disposition':'attachment; filename=\"Best-Immigration-Engagement.txt\"'}:{})}});}");
// This host serves static HTML before the Worker and does not apply _headers.
// Route HTML through the same security wrapper as APIs; keep other assets static.
const hostedHtml={},htmlFiles=[];
function collectHtml(dir,prefix=''){
 for(const entry of readdirSync(dir,{withFileTypes:true})){
  const relative=prefix+entry.name,absolute=dir+'/'+entry.name;
  if(entry.isDirectory())collectHtml(absolute,relative+'/');
  else if(entry.name.endsWith('.html')){
   const html=readFileSync(absolute,'utf8');htmlFiles.push(absolute);hostedHtml['/'+relative]=html;
   const alias='/'+relative.slice(0,-5);hostedHtml[alias]=html;hostedHtml[alias+'/']=html;
   if(entry.name==='index.html'){const route='/'+prefix;hostedHtml[route]=html;if(route!=='/')hostedHtml[route.slice(0,-1)]=html;}
  }
 }
}
collectHtml('dist/client');
worker='const hostedHtml='+JSON.stringify(hostedHtml)+';\n'+worker;
worker=worker.replace('response=await administrativeGuard(checked,env)||await application.fetch(checked,env);',`response=Object.hasOwn(hostedHtml,path)?(['GET','HEAD'].includes(request.method)?new Response(request.method==='HEAD'?null:hostedHtml[path],{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'}}):new Response('Method not allowed',{status:405,headers:{Allow:'GET, HEAD'}})):await administrativeGuard(checked,env)||await application.fetch(checked,env);`);
await build({stdin:{contents:worker,resolveDir:process.cwd()+'/worker',sourcefile:'index.js'},bundle:true,format:'esm',platform:'browser',target:'es2022',outfile:'dist/server/index.js'});
for(const file of htmlFiles)rmSync(file);
cpSync('.openai/hosting.json','dist/.openai/hosting.json');console.log('Built Worker, static assets and cloud storage declaration.');

cpSync('worker/auth.js','dist/server/auth.js');
