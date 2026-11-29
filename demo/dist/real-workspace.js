// Real accounts start empty. Demo fixtures are never a real account's defaults.
export function emptyWorkspace(seed, profile={}, user={}) {
 const data=structuredClone(seed);
 for(const key of Object.keys(data))if(Array.isArray(data[key])&&key!=='stages')data[key]=[];
 Object.assign(data,{business:profile.business||'',user:profile.user||'',industry:profile.industry||'Services',businessProfile:structuredClone(profile),plan:'No paid plan',integrations:[],pending:0,industryRecords:[],policies:[],checklists:{},messages:[],onboardingPackages:[]});
 data.team=user.id?[{id:user.id,name:profile.user||user.email||'',email:user.email||'',role:'Owner'}]:[];
 return data;
}
const sorted=v=>v&&typeof v==='object'?Array.isArray(v)?v.map(sorted):Object.fromEntries(Object.keys(v).sort().filter(k=>v[k]!==undefined).map(k=>[k,sorted(v[k])])):v;
const canonical=v=>JSON.stringify(sorted(v));
const same=(a,b)=>canonical(a)===canonical(b);
export function cleanLegacyExamples(input,fixtures) {
 const data=structuredClone(input),candidates=new Map();
 for(const [key,rows] of Object.entries(data)){
  if(!Array.isArray(rows))continue;
  for(const row of rows){
   if(!row||typeof row!=='object')continue;
   const exact=(fixtures[key]||[]).some(f=>same(row,f.id==='*'?{...f,id:row.id}:f));
   if(exact)candidates.set(key+'\0'+row.id,{key,row});
  }
 }
 // Keep examples referenced by genuine or modified records; do not orphan user work.
 const references=value=>{const found=[];const walk=(v,k)=>{if(Array.isArray(v))v.forEach(x=>walk(x,k));else if(v&&typeof v==='object')Object.entries(v).forEach(([key,x])=>walk(x,key));else if(typeof v==='string'&&k!=='id')found.push(v)};walk(value,'');return found};
 let again=true;while(again){again=false;const kept=Object.entries(data).flatMap(([key,rows])=>Array.isArray(rows)?rows.filter(r=>r&&typeof r==='object'&&!candidates.has(key+'\0'+r.id)):[]);const refs=new Set(kept.flatMap(references));for(const [id,{row}]of candidates)if(refs.has(row.id)){candidates.delete(id);again=true}}
 const removed={};for(const {key,row}of candidates.values()){(removed[key]??=[]).push(row);data[key]=data[key].filter(r=>r.id!==row.id)}
 return {data,removed,changed:candidates.size>0};
}
