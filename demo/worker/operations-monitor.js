// Owner-only operational evidence. Never treats configuration as a completed live test.
const day=86400000;
export async function operationsSchema(db){
 await db.prepare('CREATE TABLE IF NOT EXISTS novatek_operation_alerts(id TEXT PRIMARY KEY,severity TEXT NOT NULL,title TEXT NOT NULL,detail TEXT NOT NULL,view TEXT NOT NULL,first_seen INTEGER NOT NULL,last_seen INTEGER NOT NULL,resolved INTEGER)').run();
 await db.prepare('CREATE TABLE IF NOT EXISTS novatek_operation_evidence(id TEXT PRIMARY KEY,checked INTEGER NOT NULL,detail TEXT NOT NULL)').run();
}
const exists=async(db,name)=>!!await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?").bind(name).first();
export async function refreshOperations(env,now=Date.now()){
 const db=env.DB;if(!db||!env.NOVATEK_OWNER_USER_ID)return [];
 await operationsSchema(db);const alerts=[];
 const add=(id,severity,title,detail,view)=>alerts.push({id,severity,title,detail,view});
 let last=null;if(await exists(db,'novatek_job_runs'))last=await db.prepare("SELECT status,started,finished FROM novatek_job_runs WHERE kind='timer' ORDER BY started DESC LIMIT 1").first();
 if(!last||last.status==='Failed'||last.status==='Interrupted'||(last.finished||last.started)<now-15*60000)add('scheduler','critical','Background jobs need attention','Open background history. Check the five-minute scheduler and its HTTP result; do not resend queued work blindly.','Service & recovery');
 if(await exists(db,'novatek_delivery')){
  // Platform-owner overview covers subscriber sends too, but exposes only counts.
  const rows=(await db.prepare("SELECT status,count(*) AS count FROM novatek_delivery WHERE (status IN ('failed','uncertain','bounced','complained','blocked') OR (status='sending' AND last_attempt<?) OR (status='queued' AND due<?) OR (status='accepted' AND last_attempt<?)) AND created>=? GROUP BY status").bind(now-15*60000,now-15*60000,now-day,now-7*day).all()).results||[];
  if(rows.length)add('email','warning','Email delivery needs review',rows.map(r=>r.status+': '+r.count).join(' · ')+'. Review Email delivery history. Check uncertain sends with the provider before retrying.','Email');
 }
 if(await exists(db,'novatek_merchant_checkouts')){
  const r=await db.prepare("SELECT count(*) AS count FROM novatek_merchant_checkouts WHERE review_reason IS NOT NULL OR status='review' OR (status='reserved' AND created<?) OR (status='processing' AND created<?) OR (status='failed' AND created>=?)").bind(now-15*60000,now-14*day,now-7*day).first();
  if(r?.count)add('merchant-payments','warning','Customer payments need review',r.count+' invoice checkout(s) need review. Check the connected business account in Stripe before collecting money again.','Service & recovery');
 }
 const sub=env.STRIPE_MODE==='live'?'novatek_subscriptions_live':'novatek_subscriptions';
 if(await exists(db,sub)){
  const r=await db.prepare("SELECT count(*) AS count FROM "+sub+" WHERE status IN ('past_due','unpaid','incomplete','incomplete_expired')").first();
  if(r?.count)add('billing','warning','Subscription payments need review',r.count+' subscription(s) require review in Billing and Stripe. Owner access remains free.','Billing');
 }
 const backup=await db.prepare("SELECT checked FROM novatek_operation_evidence WHERE id='encrypted-export'").first();
 if(!backup||backup.checked<now-day)add('backup','warning','Check your off-site backup',backup?'The last recorded encrypted export is more than 24 hours old. Save a fresh encrypted copy outside this host.':'No recent encrypted export is recorded by this monitor. Earlier independently verified backups remain valid; save a fresh copy.','Service & recovery');
 for(const a of alerts)await db.prepare('INSERT INTO novatek_operation_alerts(id,severity,title,detail,view,first_seen,last_seen,resolved) VALUES(?,?,?,?,?,?,?,NULL) ON CONFLICT(id) DO UPDATE SET severity=excluded.severity,title=excluded.title,detail=excluded.detail,view=excluded.view,last_seen=excluded.last_seen,resolved=NULL').bind(a.id,a.severity,a.title,a.detail,a.view,now,now).run();
 // Fixed IDs; a healthy subsequent observation resolves only the corresponding alert.
 for(const id of ['scheduler','email','billing','backup','merchant-payments'])if(!alerts.some(a=>a.id===id))await db.prepare('UPDATE novatek_operation_alerts SET resolved=? WHERE id=? AND resolved IS NULL').bind(now,id).run();
 await db.prepare("INSERT INTO novatek_operation_evidence(id,checked,detail) VALUES ('operations-refresh',?,'Operational checks completed') ON CONFLICT(id) DO UPDATE SET checked=excluded.checked").bind(now).run();
 return (await db.prepare('SELECT id,severity,title,detail,view,first_seen,last_seen FROM novatek_operation_alerts WHERE resolved IS NULL ORDER BY severity,first_seen').all()).results||[];
}
export async function recordEncryptedExport(db,now=Date.now()){
 await operationsSchema(db);await db.prepare("INSERT INTO novatek_operation_evidence(id,checked,detail) VALUES ('encrypted-export',?,'Encrypted envelope generated; external download and full host recovery not established') ON CONFLICT(id) DO UPDATE SET checked=excluded.checked,detail=excluded.detail").bind(now).run();
}
