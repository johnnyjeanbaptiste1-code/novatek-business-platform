// Read-only planning. These calculations never post journals or purchase stock.
export function inventoryTotals(products=[]){
 const rows=products.filter(p=>p.type==='Product'&&!p.deletedAt&&!p.launchExcluded);
 return {rows,units:rows.reduce((n,p)=>n+(Number(p.stock)||0),0),value:rows.reduce((n,p)=>n+Math.round((Number(p.stock)||0)*(Number(p.cost)||0)*100),0)/100,low:rows.filter(p=>Number(p.stock)<=Number(p.reorderPoint??10)).length};
}
export function replenishment(alerts=[],availability=[]){
 const remaining=new Map(availability.map(r=>[r.branchId+':'+r.productId,Math.max(0,r.available-Number(r.reorderPoint??10))]));
 return alerts.map(a=>{
  const target=Math.max(1,a.threshold*2),needed=Math.max(0,Math.ceil(target-a.available));let unfilled=needed;const transfers=[];
  for(const r of availability){if(!a.branchId||r.branchId===a.branchId||r.companyId!==a.companyId||r.productId!==a.productId)continue;const k=r.branchId+':'+r.productId;
   const spare=remaining.get(k)||0;
   const qty=Math.min(unfilled,spare);if(qty){transfers.push({branchId:r.branchId,branch:r.branch,qty});remaining.set(k,(remaining.get(k)||0)-qty);unfilled-=qty}if(!unfilled)break;
  }
  return {...a,target,needed,transfers,purchase:unfilled};
 });
}
export function costEstimate(plan,input={}){
 const number=(key,fallback=0)=>{const v=Number(input[key]??fallback);if(!Number.isFinite(v)||v<0||v>1e7)throw Error('Enter a valid non-negative amount.');return v};
 const annual=input.cycle==='annual',extras={sms:Math.max(0,number('sms')-plan.sms),whatsapp:Math.max(0,number('whatsapp')-plan.whatsapp),ai:Math.max(0,number('ai')-plan.ai),storage:Math.max(0,number('storage')-plan.storage),users:Math.max(0,number('users',1)-plan.seats)};
 const budget=Math.round(number('budget')*100),base=(annual?plan.annual:plan.monthly)*100;
 return {base,monthlyEquivalent:annual?Math.round(base/12):base,optionalBudget:budget,monthlyPlanningTotal:(annual?Math.round(base/12):base)+budget,extras,quoteRequired:Object.values(extras).some(n=>n>0),chargeEnabled:false};
}
