// Offline recovery into a new directory only. No live endpoint or credentials are contacted.
import {fileURLToPath} from 'node:url';import fs from 'node:fs';import path from 'node:path';import{DatabaseSync}from'node:sqlite';
import{recoveryHash}from'../worker/hosting-recovery.js';import{unseal}from'../worker/private-cases.js';
export async function restoreBundle(bundle,destination,key){
 if(bundle?.archive?.format!=='novatek-recovery-bundle-v1'||await recoveryHash(bundle.archive)!==bundle.digest)throw Error('Backup integrity check failed');
 const dbBackup=bundle.archive.database;if(dbBackup?.archive?.format!=='novatek-host-database-v1'||await recoveryHash(dbBackup.archive)!==dbBackup.digest)throw Error('Database integrity check failed');
 if(!/^[a-f0-9]{64}$/i.test(key||''))throw Error('A separately secured recovery key is required');
 if(fs.existsSync(destination))throw Error('Recovery destination must not exist');
 const tables=dbBackup.archive.tables,indexes=dbBackup.archive.indexes||[],objects=bundle.archive.objects;
 if(!Array.isArray(tables)||tables.length>100||!Array.isArray(objects)||objects.length>1000)throw Error('Invalid recovery inventory');
 const quote=s=>'"'+s.replaceAll('"','""')+'"',names=new Set();
 for(const t of tables){if(!/^novatek_[a-z0-9_]+$/.test(t.name)||names.has(t.name)||!/^CREATE TABLE\b/i.test(t.sql)||t.sql.replace(/;\s*$/,'').includes(';')||!Array.isArray(t.rows))throw Error('Invalid table');names.add(t.name)}
 const required=tables.filter(t=>['novatek_private_cases','novatek_portal_files','novatek_comm_assets'].includes(t.name)).flatMap(t=>t.rows.map(row=>({table:t.name,row})));
 if(required.length!==objects.length)throw Error('Object inventory mismatch');
 for(const {table,row}of required){const context=table==='novatek_private_cases'?row.owner+':'+row.id:row.owner+(table==='novatek_comm_assets'?':communication:':':portal:')+row.id,o=objects.filter(o=>o.table===table&&o.id===row.id&&o.key===row.object_key);if(o.length!==1||o[0].context!==context)throw Error('Missing or duplicate object');await unseal({CASE_VAULT_KEY:key},o[0].ciphertext,context);if(table!=='novatek_comm_assets')await unseal({CASE_VAULT_KEY:key},row.label,context+':label')}
 fs.mkdirSync(destination,{recursive:false});const sql=new DatabaseSync(path.join(destination,'restored.sqlite'));
 try{sql.exec('PRAGMA foreign_keys=ON; BEGIN; PRAGMA defer_foreign_keys=ON');for(const t of tables)sql.prepare(t.sql).run();for(const t of tables)for(const row of t.rows){const cols=Object.keys(row);sql.prepare('INSERT INTO '+quote(t.name)+' ('+cols.map(quote).join(',')+') VALUES ('+cols.map(()=>'?').join(',')+')').run(...cols.map(c=>row[c]))}for(const i of indexes){if(!/^CREATE (UNIQUE )?INDEX\b/i.test(i.sql)||!names.has(i.tbl_name))throw Error('Invalid index');sql.prepare(i.sql).run()}sql.exec('COMMIT');
  const canonical=rows=>rows.map(r=>JSON.stringify(Object.fromEntries(Object.entries(r).sort(([a],[b])=>a.localeCompare(b))))).sort();
  for(const t of tables)if(JSON.stringify(canonical(sql.prepare('SELECT * FROM '+quote(t.name)).all()))!==JSON.stringify(canonical(t.rows)))throw Error('Restored row mismatch');if(sql.prepare('PRAGMA foreign_key_check').all().length)throw Error('Invalid restored relationships');
  fs.mkdirSync(path.join(destination,'encrypted-objects'));for(let i=0;i<objects.length;i++)fs.writeFileSync(path.join(destination,'encrypted-objects',i+'.json'),objects[i].ciphertext,{flag:'wx'});
  fs.writeFileSync(path.join(destination,'object-manifest.json'),JSON.stringify(objects.map(({ciphertext,...o},i)=>({...o,file:i+'.json'})),null,2),{flag:'wx'});
  const report={databaseVerified:true,encryptedObjectsVerified:true,tables:tables.length,rows:tables.reduce((n,t)=>n+t.rows.length,0),objects:objects.length,fullHostingRecoveryVerified:false,remaining:bundle.archive.external,checked:new Date().toISOString()};fs.writeFileSync(path.join(destination,'verification.json'),JSON.stringify(report,null,2),{flag:'wx'});return report;
 }finally{sql.close()}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){try{const [input,destination]=process.argv.slice(2);if(!input||!destination)throw Error('Supply backup file and a new recovery directory');console.log(JSON.stringify(await restoreBundle(JSON.parse(fs.readFileSync(input,'utf8')),path.resolve(destination),process.env.NOVATEK_RECOVERY_KEY),null,2))}catch(e){console.error(e.message);process.exitCode=1}}
