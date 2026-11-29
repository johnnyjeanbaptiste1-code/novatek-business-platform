// Run after successful publication. No scheduled job, paid API or browser credentials.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {knowledge} from '../public/novatek-help-knowledge.js';
import {visualHelp} from './visual-help.mjs';
const config=JSON.parse(fs.readFileSync(new URL('./indexnow-config.json',import.meta.url),'utf8'));
const origin='https://'+config.host;
const slug=t=>t.id.toLowerCase()+'-'+t.copy.en.title.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,76).replace(/-$/,'');
const urls=[origin+'/',...['en','fr','ht','es'].flatMap(lang=>[origin+'/help/'+lang+'/',...knowledge.filter(t=>visualHelp[t.id]).map(t=>origin+'/help/'+lang+'/'+slug(t))])];
const statePath=new URL('../.sites-runtime/indexnow-last.json',import.meta.url);
const previous=fs.existsSync(statePath)?JSON.parse(fs.readFileSync(statePath,'utf8')):{};
const verified=await fetch(config.keyLocation);if(!verified.ok||(await verified.text()).trim()!==config.key)throw Error('Published verification file is not ready');
const hashes={},changed=[];
for(let i=0;i<urls.length;i+=5)await Promise.all(urls.slice(i,i+5).map(async url=>{
 const r=await fetch(url);const html=await r.text();
 if(r.status!==200||/noindex/i.test(r.headers.get('x-robots-tag')||'')||/<meta[^>]+name="robots"[^>]+content="[^"]*noindex/i.test(html))throw Error('Not eligible '+url);
 if(!html.includes('<link rel="canonical" href="'+url+'"'))throw Error('Canonical mismatch '+url);
 hashes[url]=crypto.createHash('sha256').update(html).digest('hex');
 if(previous.hashes?.[url]!==hashes[url])changed.push(url);
}));
if(!process.argv.includes('--submit')){console.log(JSON.stringify({verified:true,eligible:urls.length,changed:changed.length,submitted:false}));process.exit(0)}
if(!changed.length){console.log('No changed URLs; no repeated notification sent.');process.exit(0)}
const r=await fetch('https://api.indexnow.org/indexnow',{method:'POST',headers:{'Content-Type':'application/json; charset=utf-8'},body:JSON.stringify({...config,urlList:changed})});
const result={checkedAt:new Date().toISOString(),httpStatus:r.status,submitted:changed.length,result:r.status===200?'Received; indexing is not guaranteed':r.status===202?'Received; key validation pending':'Not accepted',urlList:changed};
console.log(JSON.stringify(result));
if(![200,202].includes(r.status))process.exit(1);
fs.mkdirSync(new URL('../.sites-runtime/',import.meta.url),{recursive:true});
fs.writeFileSync(statePath,JSON.stringify({...result,hashes},null,2)+'\n');
