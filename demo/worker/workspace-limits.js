import {trialPolicy} from './trial-policy.js';
import libraryKeys from './catalog-template-keys.json' with {type:'json'};
const includedTemplates=new Set(libraryKeys.map(k=>'library:'+k));
export const recordLimits={contacts:'contact',products:'catalogItem',deals:'deal',quotes:'quote',invoices:'invoice',expenses:'expense',orders:'order',payments:'paymentRecord',projects:'project',industryRecords:'engagement'};
export function publicWorkspace(data){const {__recordAllowance,...publicData}=data;return publicData}
// The allowance lives in the same revision-controlled row as the records. A failed
// save cannot consume an allowance, and two devices cannot spend the same slot.
export function meteredWorkspace(previous,next,{exempt=false,now=Date.now()}={}){
 const meter=structuredClone(previous.__recordAllowance||{version:1,started:now,ends:now+7*86400000,seen:{}});
 for(const [collection,feature] of Object.entries(recordLimits)){
  const included=id=>collection==='products'&&includedTemplates.has(id);
  const seen=new Set((meter.seen[collection]||(previous[collection]||[]).map(r=>r.id)).filter(id=>!included(id)));
  const additions=(next[collection]||[]).filter(r=>!included(r.id)&&!seen.has(r.id));
  if(!exempt&&additions.length&&(now>=meter.ends||seen.size+additions.length>trialPolicy.features[feature])){
   const e=Error(now>=meter.ends?'Your trial has ended. Choose a plan before adding new records. Existing records remain available.':'This record type has reached its trial limit. Review your plan to continue. Your unsynchronized changes remain on this device.');
   e.status=429;e.code='workspace_allowance_reached';e.feature=feature;throw e;
  }
  for(const r of additions)seen.add(r.id);
  // Exempt accounts do not need an unbounded list of historical identifiers.
  if(!exempt)meter.seen[collection]=[...seen];
 }
 return {...next,__recordAllowance:meter};
}
