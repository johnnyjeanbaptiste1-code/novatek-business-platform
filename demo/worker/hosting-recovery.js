import {recordEncryptedExport} from './operations-monitor.js';
// Platform-owner export. It is deliberately separate from tenant snapshots.
import {authenticatedUser,accountEntitlement} from './auth.js';
import {schedulerStatus} from './background-jobs.js';
import {unseal,vaultReady} from './private-cases.js';
import {capturePortableRecovery} from './portable-recovery.js';
const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export const recoveryExclusions=['novatek_recovery','novatek_host_backups'];
const identifier=name=>{if(!/^novatek_[a-z0-9_]+$/.test(name))throw Error('Unexpected table name');return '"'+name+'"'};
export const recoveryHash=async v=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(v)))),b=>b.toString(16).padStart(2,'0')).join('');
export async function captureHostingDatabase(db){
 if(typeof db.batch!=='function')throw Error('Consistent database snapshots require batch support');
 const inventory=(await db.prepare("SELECT type,name,tbl_name,sql FROM sqlite_master WHERE name LIKE 'novatek_%' AND sql IS NOT NULL ORDER BY type,name").all()).results;
 const tables=inventory.filter(x=>x.type==='table'&&!x.name.startsWith('novatek_drill_')&&!recoveryExclusions.includes(x.name));
 if(tables.length>100)throw Error('Snapshot requires a larger export window');
 const queries=tables.map(t=>db.prepare('SELECT * FROM '+identifier(t.name)+' LIMIT 20001'));
 // D1 batch statements run in a transaction, so all tables share a consistent point in time.
 queries.push(db.prepare("SELECT type,name,tbl_name,sql FROM sqlite_master WHERE name LIKE 'novatek_%' AND sql IS NOT NULL ORDER BY type,name"));
 const results=await db.batch(queries);
 if(JSON.stringify(inventory)!==JSON.stringify(results.at(-1).results))throw Error('Schema changed during backup; retry');
 const records=tables.map((table,i)=>{if(results[i].results.length>20000)throw Error('Table exceeds bounded backup limit');return {name:table.name,sql:table.sql,rows:results[i].results}});
 const archive={format:'novatek-host-database-v1',created:new Date().toISOString(),release:'2026-09-27-operations-1',tables:records,indexes:inventory.filter(x=>x.type==='index'&&tables.some(t=>t.name===x.tbl_name)),excluded:recoveryExclusions,external:['Supabase authentication and storage','Provider credentials','Uploaded media','DNS and hosting account settings','Application source archive']};
 if(new TextEncoder().encode(JSON.stringify(archive)).length>24000000)throw Error('Snapshot exceeds bounded backup limit');
 return {archive,digest:await recoveryHash(archive)};
}
export async function hostedDatabaseDrill(db){
 const backup=await captureHostingDatabase(db),suffix=crypto.randomUUID().replaceAll('-',''),prefix='novatek_drill_'+suffix+'_';
 const tables=backup.archive.tables,indexes=backup.archive.indexes,map=new Map([...tables,...indexes].map((t,i)=>[t.name,prefix+i]));
 const schema=sql=>sql.replace(/\bnovatek_[a-z0-9_]+\b/g,name=>map.get(name)||name);
 const sorted=rows=>rows.map(row=>JSON.stringify(Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))))).sort();
 const quote=name=>'"'+name.replaceAll('"','""')+'"';let report;
 try{
  const statements=[db.prepare('PRAGMA defer_foreign_keys=ON'),...tables.map(t=>db.prepare(schema(t.sql)))];
  for(const t of tables){
   if(t.rows.length){const columns=Object.keys(t.rows[0]);statements.push(db.prepare('INSERT INTO '+identifier(map.get(t.name))+' ('+columns.map(quote).join(',')+') SELECT '+columns.map((_,i)=>"json_extract(value,'$["+i+"]')").join(',')+' FROM json_each(?)').bind(JSON.stringify(t.rows.map(r=>columns.map(c=>r[c])))))}
  }
  for(const i of indexes)statements.push(db.prepare(schema(i.sql)));
  if(statements.length)await db.batch(statements);
  for(const t of tables){const rows=(await db.prepare('SELECT * FROM '+identifier(map.get(t.name))).all()).results;if(JSON.stringify(sorted(rows))!==JSON.stringify(sorted(t.rows)))throw Error('Restored data mismatch');if((await db.prepare('PRAGMA foreign_key_check('+identifier(map.get(t.name))+')').all()).results.length)throw Error('Restored relationships invalid')}
  report={verified:true,scope:'Isolated table restore in the current hosting database',created:new Date().toISOString(),digest:backup.digest,tables:tables.map(t=>({name:t.name,rows:t.rows.length})),hostingRecoveryVerified:false,externalChecksPending:backup.archive.external};
 }finally{
  // Only newly allocated drill tables may be removed. Original tables are never targets.
  const cleanup=[db.prepare('PRAGMA defer_foreign_keys=ON'),...tables.slice().reverse().map(t=>db.prepare('DROP TABLE IF EXISTS '+identifier(map.get(t.name))))];
  await db.batch(cleanup);
 }
 return report;
}
export async function captureRecoveryBundle(env){
 if(!vaultReady(env))throw Error('Private storage unavailable');
 const backup=await captureHostingDatabase(env.DB),objects=[];let bytes=0;
 for(const table of backup.archive.tables.filter(t=>['novatek_private_cases','novatek_portal_files','novatek_comm_assets'].includes(t.name))){
  for(const row of table.rows){const file=await env.CASE_FILES.get(row.object_key);if(!file)throw Error('Missing private object');const ciphertext=await file.text(),context=table.name==='novatek_private_cases'?row.owner+':'+row.id:row.owner+(table.name==='novatek_comm_assets'?':communication:':':portal:')+row.id;await unseal(env,ciphertext,context);if(table.name!=='novatek_comm_assets')await unseal(env,row.label,context+':label');bytes+=new TextEncoder().encode(ciphertext).length;if(bytes>20000000)throw Error('Recovery bundle exceeds bounded export size');objects.push({table:table.name,id:row.id,key:row.object_key,context,ciphertext});}
 }
 // Detect a concurrent private-file save instead of exporting mismatched pointers.
 const after=await captureHostingDatabase(env.DB);for(const name of ['novatek_private_cases','novatek_portal_files','novatek_comm_assets'])if(JSON.stringify(after.archive.tables.find(t=>t.name===name)?.rows)!==JSON.stringify(backup.archive.tables.find(t=>t.name===name)?.rows))throw Error('Private files changed during export');
 const archive={format:'novatek-recovery-bundle-v1',database:backup,objects,created:new Date().toISOString(),external:['Authentication account recovery','Separate encryption key escrow','Provider credentials and DNS','Matching application release']};
 if(new TextEncoder().encode(JSON.stringify(archive)).length>40000000)throw Error('Recovery bundle exceeds bounded export size');
 return {archive,digest:await recoveryHash(archive)};
}
export async function hostingRecoveryEndpoint(request,env){
 const user=await authenticatedUser(request,env);
 if(!user)return json({error:'Sign in to continue'},401);
 if(!accountEntitlement(user,env).unlimited)return json({error:'Only the platform owner can manage hosting recovery'},403);
 if(!env.DB)return json({error:'Storage unavailable'},503);
 try{
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS novatek_recovery_verifications(id TEXT PRIMARY KEY,created TEXT NOT NULL,report TEXT NOT NULL)').run();
  if(request.method==='GET'){const last=await env.DB.prepare('SELECT report FROM novatek_recovery_verifications ORDER BY created DESC LIMIT 1').first();return json({lastRecovery:last?JSON.parse(last.report):null,scheduler:await schedulerStatus(env.DB),runs:(await env.DB.prepare('SELECT kind,started,finished,status,result FROM novatek_job_runs ORDER BY started DESC LIMIT 20').all()).results,hostingRecoveryVerified:false,required:['Export the full application database','Restore into an isolated empty database and compare every table','Restore the matching application build','Verify authentication, media, DNS and provider settings separately']})}
  if(request.method!=='POST')return json({error:'Method not allowed'},405);
  if(request.headers.get('Origin')!==new URL(request.url).origin)return json({error:'Invalid origin'},403);
  const text=await request.text();if(text.length>4096)return json({error:'Request too large'},413);
  const portable=JSON.parse(text);if(portable.action==='portable-bundle'){const backup=await capturePortableRecovery(env,portable.publicKey);await recordEncryptedExport(env.DB);return json(backup);}
  const body=JSON.parse(text);if(['export','bundle'].includes(body.action))return json({error:'Use the encrypted portable recovery export. Unencrypted full-database downloads are disabled.'},403);if(body.action==='bundle')return json(await captureRecoveryBundle(env));if(body.action==='drill'){const report=await hostedDatabaseDrill(env.DB);await env.DB.prepare('INSERT INTO novatek_recovery_verifications(id,created,report) VALUES (?,?,?)').bind(crypto.randomUUID(),report.created,JSON.stringify(report)).run();return json(report)}if(body.action!=='export')return json({error:'Unknown operation'},400);
  return json(await captureHostingDatabase(env.DB));
 }catch{return json({error:'Recovery operation failed. No completion has been confirmed.'},503)}
}
