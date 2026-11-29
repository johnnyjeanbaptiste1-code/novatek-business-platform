import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {demoIndexingResponse} from '../worker/demo-indexing.js';
const shell=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
const canonical='<link rel="canonical" href="https://demo.novatekbusinesssolutions.com/">';
const robots='<meta name="robots" content="noindex, follow">';
for(const [query,noindex] of [['',false],['?utm_source=test',false],['?preview=CRM',false],['?view=CRM',true],['?industry=immigration',true],['?demo=1',true],['?view=',true],['?view=CRM&demo=1&industry=immigration',true],['?utm_source=test&demo=1',true]]){
 test('server HTML indexing for '+(query||'plain root'),async()=>{
  const response=await demoIndexingResponse(new Response(shell,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'}}),new Request('https://demo.novatekbusinesssolutions.com/'+query));
  const html=await response.text(),head=html.split('</head>')[0];
  assert.equal(response.status,200);assert.equal(response.headers.get('Location'),null);
  assert.equal(head.split(canonical).length-1,1);
  assert.equal(head.includes(robots),noindex);
  assert.equal(html.replace(robots,''),shell);
  assert.equal(response.headers.get('Cache-Control'),'no-cache');
 });
}
test('API and other pages are unchanged',async()=>{
 for(const path of ['/api/health?view=CRM','/auth.html?demo=1','/subscriber-onboarding.html?demo=1']){
  const response=new Response(shell,{headers:{'Content-Type':'text/html'}});
  assert.equal(await demoIndexingResponse(response,new Request('https://demo.novatekbusinesssolutions.com'+path)),response);
 }
});
test('redirect and HEAD responses remain unchanged',async()=>{
 for(const [response,method] of [[Response.redirect('https://example.com'), 'GET'],[new Response(null,{headers:{'Content-Type':'text/html'}}),'HEAD']]){
  assert.equal(await demoIndexingResponse(response,new Request('https://demo.novatekbusinesssolutions.com/?demo=1',{method})),response);
 }
});
