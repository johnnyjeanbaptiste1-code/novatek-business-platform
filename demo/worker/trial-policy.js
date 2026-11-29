// Shared server policy. Counts are lifetime trial allowances, never daily resets.
export const trialPolicy = Object.freeze({
  version:'2026-09-24', days:7, variableCostCents:100, maxActiveUsers:2,
  maxStoredBytes:10*1024*1024, maxFileBytes:2*1024*1024,
  features:Object.freeze({
    contact:10, catalogItem:10, engagement:3, deal:3, appointment:3, project:3,
    quote:3, invoice:3, expense:3, order:3, paymentRecord:3, inventoryAdjustment:3,
    reportPerType:2, forecast:2, export:2, teamInvitation:1, integrationTest:2,
    messageDraft:5, followup:3, barcodeScan:5, documentExtraction:3, upload:3,
    aiCompose:2, aiTranslate:2, aiSummary:2, aiLead:2, aiMeeting:2, aiForecast:2,
    emailSend:3, smsSend:0, whatsappSend:0, smsSimulation:2, whatsappSimulation:2
  })
});

export class TrialDenied extends Error {constructor(message,status=403){super(message);this.status=status}}
async function schema(db){await db.prepare("CREATE TABLE IF NOT EXISTS novatek_trial_limits (id TEXT PRIMARY KEY, starts INTEGER NOT NULL, ends INTEGER NOT NULL, revision INTEGER NOT NULL DEFAULT 0, usage TEXT NOT NULL DEFAULT '{}', cost INTEGER NOT NULL DEFAULT 0, requests TEXT NOT NULL DEFAULT '{}')").run()}
export async function startTrial(db,id,now=Date.now()){
  await schema(db);
  await db.prepare('INSERT OR IGNORE INTO novatek_trial_limits (id,starts,ends) VALUES (?,?,?)').bind(id,now,now+trialPolicy.days*86400000).run();
  return readTrial(db,id);
}
export async function readTrial(db,id){await schema(db);return await db.prepare('SELECT * FROM novatek_trial_limits WHERE id=?').bind(id).first()||null}

// INTERNAL ONLY: each operation must authenticate membership, reserve here, then
// invoke its provider once. Clients must never choose cost, trial ID or feature.
// A duplicate reservation is not permission to call a provider again.
export async function reserveTrial(db,id,{feature,requestId,maxCostCents=0,variant=''},now=Date.now()){
  if(!Object.hasOwn(trialPolicy.features,feature)||!Number.isSafeInteger(maxCostCents)||maxCostCents<0||!/^[a-zA-Z0-9_-]{8,100}$/.test(requestId||''))throw new TrialDenied('Invalid operation.',400);
  if((feature.startsWith('ai')||feature==='emailSend')&&maxCostCents===0)throw new TrialDenied('A server-calculated maximum cost is required.',400);
  if(variant&&(!/^[a-zA-Z0-9_-]{1,60}$/.test(variant)||feature!=='reportPerType'))throw new TrialDenied('Invalid report type.',400);
  if(feature==='reportPerType'&&!['pnl','balance','cashflow','equity','ar','ap','inventory','budget','kpi','sales','forecast','cash13'].includes(variant))throw new TrialDenied('Unknown report type.',400);
  const key=feature+(variant?':'+variant:''), fingerprint=JSON.stringify([key,maxCostCents]);
  for(let attempt=0;attempt<8;attempt++){
    const row=await readTrial(db,id);if(!row||row.ends<=now)throw new TrialDenied('The trial is not active.');
    const usage=JSON.parse(row.usage),requests=JSON.parse(row.requests);
    if(Object.hasOwn(requests,requestId)){if(requests[requestId]!==fingerprint)throw new TrialDenied('Request ID already used for another operation.',409);return {duplicate:true}}
    if((usage[key]||0)>=trialPolicy.features[feature])throw new TrialDenied('This feature’s trial allowance is used. Upgrade to continue.',429);
    if(row.cost+maxCostCents>trialPolicy.variableCostCents)throw new TrialDenied('Trial service budget reached.',429);
    usage[key]=(usage[key]||0)+1;requests[requestId]=fingerprint;
    const result=await db.prepare('UPDATE novatek_trial_limits SET usage=?,cost=?,requests=?,revision=revision+1 WHERE id=? AND revision=? AND ends>?').bind(JSON.stringify(usage),row.cost+maxCostCents,JSON.stringify(requests),id,row.revision,now).run();
    if(result.meta.changes===1)return {duplicate:false,remaining:trialPolicy.features[feature]-usage[key],reservedCostCents:row.cost+maxCostCents};
  }
  throw new TrialDenied('Another action is in progress. Retry with the same request ID.',409);
}
