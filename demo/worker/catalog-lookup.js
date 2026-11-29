import {authenticatedUser} from './auth.js';
import {validGTIN,productSuggestion} from '../dist/catalog-lookup-model.js';
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
const hosts=new Set(['world.openfoodfacts.org','world.openbeautyfacts.org','world.openpetfoodfacts.org','world.openproductsfacts.org']);
export async function readPublicProduct(code,lang,fetcher=fetch){
 let url=new URL('https://world.openfoodfacts.org/api/v3/product/'+code);url.search=new URLSearchParams({product_type:'all',lc:lang,fields:'code,product_name,generic_name,brands,quantity,product_type'}).toString();
 const signal=AbortSignal.timeout(8000);
 for(let n=0;n<4;n++){
  const r=await fetcher(url,{signal,redirect:'manual',headers:{'User-Agent':'NovaTekBusinessManagement/1.0 (info@novatekbusinesssolutions.com)','Accept':'application/json'}});
  if([301,302,303,307,308].includes(r.status)){const next=new URL(r.headers.get('Location'),url);if(next.protocol!=='https:'||!hosts.has(next.hostname)||next.port||next.username||next.password||!next.pathname.startsWith('/api/v3/product/'))throw Error('Invalid provider redirect');url=next;continue;}
  if(r.status===404)return null;if(!r.ok)throw Error('Provider unavailable');
  const reader=r.body.getReader(),chunks=[];let size=0;while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>65536){await reader.cancel();throw Error('Provider response too large')}chunks.push(value)}
  const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length}return productSuggestion(JSON.parse(new TextDecoder().decode(bytes)),code);
 }throw Error('Too many redirects');
}
async function reserve(db,key,limit){return !!await db.prepare('INSERT INTO novatek_catalog_lookup_usage(id,used) VALUES (?,1) ON CONFLICT(id) DO UPDATE SET used=used+1 WHERE used<? RETURNING used').bind(key,limit).first()}
export async function catalogLookupEndpoint(request,env){
 if(request.method!=='POST')return json({error:'Method not allowed.'},405);
 if(request.headers.get('Origin')!==new URL(request.url).origin)return json({error:'Invalid origin.'},403);
 const user=env.AUTH_MODE==='supabase'?await authenticatedUser(request,env):null;if(!user)return json({error:'Sign in for free online product lookup. Your saved catalog works offline.'},401);
 let code,lang;try{const text=await request.text();if(text.length>512)throw Error();const b=JSON.parse(text);code=String(b.code||'').trim();lang=['en','fr','es'].includes(b.lang)?b.lang:'en';if(!validGTIN(code))throw Error()}catch{return json({error:'Enter a valid UPC or EAN barcode. SKUs search your own catalog only.'},400)}
 if(!env.DB)return json({error:'Online lookup is unavailable. Enter the product manually.'},503);
 try{
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS novatek_catalog_lookup_usage(id TEXT PRIMARY KEY,used INTEGER NOT NULL)').run();
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS novatek_catalog_lookup_cache(id TEXT PRIMARY KEY,data TEXT NOT NULL,expires INTEGER NOT NULL)').run();
  const now=Date.now(),day=new Date(now).toISOString().slice(0,10),minute=Math.floor(now/60000),key=code+':'+lang;
  const cached=await env.DB.prepare('SELECT data FROM novatek_catalog_lookup_cache WHERE id=? AND expires>?').bind(key,now).first();if(cached)return json(JSON.parse(cached.data));
  if(!await reserve(env.DB,'user:'+user.id+':'+minute,10)||!await reserve(env.DB,'global:'+minute,50)||!await reserve(env.DB,'day:'+day,1000))return json({error:'Free lookup limit reached. Try later or enter the product manually.'},429);
  const product=await readPublicProduct(code,lang),result={product};await env.DB.prepare('INSERT INTO novatek_catalog_lookup_cache(id,data,expires) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data,expires=excluded.expires').bind(key,JSON.stringify(result),now+(product?86400000:3600000)).run();return json(result);
 }catch{return json({error:'Free product lookup is unavailable. Enter the product manually.'},503)}
}
