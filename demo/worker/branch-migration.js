// Read-only projections keep legacy records authoritative and avoid copying revenue twice.
const cents=n=>Math.round((Number(n)||0)*100),active=x=>!x.deletedAt&&!['draft','void','voided','cancelled','canceled'].includes(String(x.status||'').toLowerCase());
const paid=x=>!x.deletedAt&&!['failed','pending','void','voided','cancelled','canceled','refunded'].includes(String(x.status||'').toLowerCase());
export function migrationCandidates(ws={},vendors={}){
 const rows=[];const add=(kind,r,companyId,amount=0,extra={})=>rows.push({key:kind+':'+r.id,kind,sourceId:r.id,companyId,label:String(r.name||r.number||r.id),date:r.date||'',amount,...extra});
 for(const r of ws.invoices||[])if(!r.deletedAt)add('invoice',r,r.companyId||'main',cents(Math.max(0,(r.lines||[]).reduce((n,l)=>n+l.qty*l.price,0)-Number(r.discount||0))*(1+Number(r.tax||0)/100)));
 for(const r of ws.expenses||[])if(!r.deletedAt)add('expense',r,r.companyId||'main',cents(r.amount));
 for(const kind of ['projects','orders','quotes','contacts','tasks','messages','onboardingPackages'])for(const r of ws[kind]||[])if(!r.deletedAt)add(kind,r,r.companyId||'main');
 for(const r of ws.products||[])if(!r.deletedAt&&!r.launchExcluded&&r.type==='Product'&&Number(r.stock)>0)add('stock',r,r.companyId||'main',Math.round(cents(r.cost)*Number(r.stock)),{qty:Number(r.stock),unit:String(r.unit||'unit'),unitCost:cents(r.cost),name:String(r.name),sku:String(r.sku||r.id)});
 for(const r of vendors.bills||[])add('vendorBill',r,r.entityId,cents(r.amount*(r.fxRate||1)));
 return rows;
}
export async function migrationFingerprint(records){const data=new TextEncoder().encode(JSON.stringify(records));return [...new Uint8Array(await crypto.subtle.digest('SHA-256',data))].map(n=>n.toString(16).padStart(2,'0')).join('')}
export function legacyProjection(ws={},vendors={},assignments=[]){const journal=[],records=[];const post=(a,date,debit,credit,amount,suffix='')=>{if(amount>0)journal.push({id:'legacy:'+a.key+':'+suffix,branchId:a.branchId,companyId:a.companyId,at:date||a.at,ref:a.sourceId,debit,credit,amount,legacy:true})};
 for(const a of assignments){let r;
 if(a.kind==='invoice'){r=(ws.invoices||[]).find(x=>x.id===a.sourceId);if(r&&active(r)){const net=cents(Math.max(0,(r.lines||[]).reduce((n,l)=>n+l.qty*l.price,0)-Number(r.discount||0))),tax=Math.round(net*Number(r.tax||0)/100);post(a,r.date,'Accounts receivable','Sales',net,'net');post(a,r.date,'Accounts receivable','Sales tax payable',tax,'tax');for(const p of (ws.payments||[]).filter(p=>p.invoice===r.id&&paid(p)))post(a,p.date,'Cash','Accounts receivable',cents(p.amount),p.id)}}
 else if(a.kind==='expense'){r=(ws.expenses||[]).find(x=>x.id===a.sourceId);if(r&&active(r))post(a,r.date,'Operating expense',r.status==='Paid'?'Cash':'Accounts payable',cents(r.amount),'expense')}
 else if(a.kind==='vendorBill'){r=(vendors.bills||[]).find(x=>x.id===a.sourceId);if(r?.status==='Approved'){const rate=r.fxRate||1;post(a,r.date,r.opening?'Opening equity':'Operating expense','Accounts payable',cents(r.amount*rate),'bill');for(const p of (vendors.payments||[]).filter(p=>p.billId===r.id))post(a,p.date,'Accounts payable','Cash',cents(p.amount*(p.fxRate||rate)),p.id);for(const p of (vendors.credits||[]).filter(p=>p.billId===r.id))post(a,p.date,'Accounts payable',r.opening?'Opening equity':'Operating expense',cents(p.amount*(p.fxRate||rate)),p.id);for(const p of (vendors.refunds||[]).filter(p=>p.billId===r.id))post(a,p.date,'Cash','Operating expense',cents(p.amount*(p.fxRate||rate)),p.id)}}
 else r=(ws[a.kind]||[]).find(x=>x.id===a.sourceId);
 if(r&&!r.deletedAt)records.push({key:a.key,branchId:a.branchId,companyId:a.companyId,kind:a.kind,sourceId:a.sourceId,name:String(r.name||r.number||r.id),status:String(r.status||''),date:r.date||''});
 }return {journal,records};
}
