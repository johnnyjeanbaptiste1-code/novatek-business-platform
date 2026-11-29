import {vendorCash} from './cash-planning-model.js';
export function financialWorkspace(ws={},vendors={},branches={}){
 const currency=ws.businessProfile?.currency||'USD',entities=vendors.entities||[{id:'main',currency}],directory=(branches.branches||[]).map(b=>({id:b.id,name:b.name,currency:entities.find(c=>c.id===b.companyId)?.currency||'',companyId:b.companyId})),assignments=branches.assignments||[];
 const assigned=(kind,id)=>assignments.find(a=>a.kind===kind&&a.sourceId===id)?.branchId||'';
 const cash=vendorCash(vendors,currency).map(r=>{const collection=r.id.startsWith('vendor-payments:')?'payments':'refunds',p=(vendors[collection]||[]).find(p=>r.id==='vendor-'+collection+':'+p.id);return {...r,currency,branchId:assigned('vendorBill',p?.billId)}});
 for(const r of branches.journal||[]){const b=directory.find(b=>b.id===r.branchId);if(!b?.currency||r.legacy||r.debit!=='Cash'&&r.credit!=='Cash'||r.debit==='Opening equity'||r.credit==='Opening equity')continue;cash.push({id:'branch:'+r.id,branchId:b.id,currency:b.currency,date:String(r.at||'').slice(0,10),amount:r.amount*(r.debit==='Cash'?1:-1),description:r.description||r.ref||r.id,kind:'Branch transaction'})}
 return {...ws,bankBranches:directory,financeSources:cash,payments:(ws.payments||[]).map(r=>({...r,bankBranchId:assigned('invoice',r.invoice)})),expenses:(ws.expenses||[]).map(r=>({...r,bankBranchId:assigned('expense',r.id)}))};
}
