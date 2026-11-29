import {DatabaseSync} from 'node:sqlite';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {recoveryHash} from '../worker/hosting-recovery.js';
const quote=name=>{if(!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name))throw Error('Invalid identifier');return '"'+name+'"'};
const order=rows=>rows.map(row=>JSON.stringify(Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))))).sort();
function validateSchema(sql,type,name){
 const clean=String(sql||'').trim().replace(/;$/,'');
 if(clean.includes(';')||/\b(ATTACH|DETACH|PRAGMA|TRIGGER|VIRTUAL)\b/i.test(clean))throw Error('Unsupported recovery schema');
 const expression=type==='table'?/^CREATE TABLE(?: IF NOT EXISTS)?\s+["`\[]?(novatek_[a-z0-9_]+)["`\]]?\s*\(/i:/^CREATE (?:UNIQUE )?INDEX(?: IF NOT EXISTS)?\s+["`\[]?(novatek_[a-z0-9_]+)["`\]]?\s+ON\s+["`\[]?novatek_[a-z0-9_]+["`\]]?\s*\(/i;
 if(expression.exec(clean)?.[1]!==name)throw Error('Recovery schema name mismatch');
 return clean;
}
export async function restoreDrill(backup,target){
 if(backup?.archive?.format!=='novatek-host-database-v1'||backup.digest!==await recoveryHash(backup.archive))throw Error('Backup checksum failed');
 if(target!==':memory:'&&existsSync(target))throw Error('Recovery target must not exist. Never restore over a working database.');
 const {tables,indexes}=backup.archive;
 if(!Array.isArray(tables)||!Array.isArray(indexes)||tables.length>100||new Set(tables.map(t=>t.name)).size!==tables.length)throw Error('Invalid table inventory');
 const sql=new DatabaseSync(target);let began=false;
 try{
  sql.exec('PRAGMA foreign_keys=OFF; BEGIN');began=true;
  for(const table of tables){
   sql.exec(validateSchema(table.sql,'table',table.name));
   const columns=sql.prepare('PRAGMA table_info('+quote(table.name)+')').all().map(c=>c.name);
   if(!Array.isArray(table.rows)||table.rows.length>20000)throw Error('Invalid table rows');
   for(const row of table.rows){
    if(JSON.stringify(Object.keys(row).sort())!==JSON.stringify([...columns].sort()))throw Error('Column inventory mismatch');
    sql.prepare('INSERT INTO '+quote(table.name)+' ('+columns.map(quote).join(',')+') VALUES ('+columns.map(()=>'?').join(',')+')').run(...columns.map(c=>row[c]));
   }
  }
  for(const index of indexes)sql.exec(validateSchema(index.sql,'index',index.name));
  if(sql.prepare('PRAGMA foreign_key_check').all().length)throw Error('Restored relationship check failed');
  if(sql.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Restored database integrity failed');
  for(const table of tables)if(JSON.stringify(order(sql.prepare('SELECT * FROM '+quote(table.name)).all()))!==JSON.stringify(order(table.rows)))throw Error('Restored table comparison failed');
  sql.exec('COMMIT');began=false;
  return {verified:true,scope:'Full exported application database restored into a separate SQLite database',created:new Date().toISOString(),backupCreated:backup.archive.created,digest:backup.digest,tables:tables.map(t=>({name:t.name,rows:t.rows.length})),externalChecksPending:backup.archive.external,hostingRecoveryVerified:false};
 }catch(error){if(began)sql.exec('ROLLBACK');throw error}finally{sql.close()}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const [input,target,report]=process.argv.slice(2);
 if(!input||!target||!report)throw Error('Usage: node ops/restore-drill.mjs backup.json NEW-empty-target.sqlite report.json');
 const result=await restoreDrill(JSON.parse(readFileSync(input,'utf8')),resolve(target));
 writeFileSync(report,JSON.stringify(result,null,2),{flag:'wx'});console.log('Isolated database recovery verified. External hosting checks remain separate.');
}
