// All projections are dated recorded obligations, not predicted sales or payroll.
const active=r=>!r.deletedAt&&!['draft','void','voided','cancelled','canceled','failed','pending'].includes(String(r.status||'').toLowerCase());
const cents=n=>Math.round(Number(n||0)*100);
const day=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'')&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
export function vendorCash(vendors={},currency='USD'){
 if(vendors.entities?.find(e=>e.id==='main')?.currency&&vendors.entities.find(e=>e.id==='main').currency!==currency)return [];
 const bills=new Map((vendors.bills||[]).filter(b=>b.entityId==='main'&&!b.deletedAt&&b.status==='Approved').map(b=>[b.id,b]));
 return ['payments','refunds'].flatMap(kind=>(vendors[kind]||[]).filter(p=>p.entityId==='main'&&active(p)&&bills.has(p.billId)).map(p=>{
  const bill=bills.get(p.billId),rate=(p.currency||bill.currency||currency)===currency?1:Number(p.fxRate);
  return {id:'vendor-'+kind+':'+p.id,date:p.date,description:bill.number||bill.name||p.id,amount:cents(Number(p.amount)*rate)*(kind==='payments'?-1:1),kind:kind==='payments'?'Vendor payment':'Vendor refund'};
 })).filter(r=>day(r.date)&&Number.isSafeInteger(r.amount)&&r.amount!==0);
}
export function forecast(workspace,{vendors={},asOf,opening=0,receiptsPercent=100,outflowsPercent=100}={}){
 if(!day(asOf))throw Error('A valid forecast start date is required.');
 if(!Number.isFinite(opening)||[receiptsPercent,outflowsPercent].some(n=>!Number.isFinite(n)||n<0||n>300))throw Error('Invalid forecast scenario.');
 const currency=workspace.businessProfile?.currency||'USD',start=Date.parse(asOf+'T00:00:00Z'),rows=Array.from({length:13},(_,i)=>({week:i+1,date:new Date(start+i*7*86400000).toISOString().slice(0,10),receipts:0,outflows:0,sources:[]})),missing=[];
 const add=(record,amount,kind,date)=>{if(!Number.isSafeInteger(amount)||amount<=0)return;if(!day(date)){missing.push(record.id);return}const offset=Math.max(0,Math.floor((Date.parse(date+'T00:00:00Z')-start)/(7*86400000)));if(offset>=13)return;const adjusted=Math.round(amount*(kind==='receipt'?receiptsPercent:outflowsPercent)/100);rows[offset][kind==='receipt'?'receipts':'outflows']+=adjusted;rows[offset].sources.push({id:record.id,label:record.number||record.name||record.id,kind,amount:adjusted/100,due:date,overdue:date<asOf})};
 for(const d of workspace.invoices||[]){if(!active(d)||String(d.status).toLowerCase()==='paid'||d.date>asOf)continue;const subtotal=(d.lines||[]).reduce((n,l)=>n+Number(l.qty||0)*Number(l.price||0),0),total=cents(Math.max(0,subtotal-Number(d.discount||0))*(1+Number(d.tax||0)/100));const paid=(workspace.payments||[]).filter(p=>p.invoice===d.id&&active(p)&&String(p.status).toLowerCase()!=='refunded'&&(!p.date||p.date<=asOf)).reduce((n,p)=>n+cents(p.amount),0);add(d,Math.max(0,total-paid),'receipt',d.due)}
 for(const e of workspace.expenses||[])if(active(e)&&String(e.status).toLowerCase()!=='paid')add(e,cents(e.amount),'outflow',e.due);
 for(const b of vendors.bills||[]){if(b.entityId!=='main'||b.status!=='Approved'||b.deletedAt||b.date>asOf)continue;if(vendors.entities?.find(e=>e.id==='main')?.currency&&vendors.entities.find(e=>e.id==='main').currency!==currency){missing.push(b.id);continue}const paid=['payments','credits'].flatMap(k=>vendors[k]||[]).filter(p=>p.billId===b.id&&p.entityId==='main'&&active(p)&&(!p.date||p.date<=asOf)).reduce((n,p)=>n+cents(p.amount),0);const rate=(b.currency||currency)===currency?1:Number(b.fxRate);if(!Number.isFinite(rate)||rate<=0){missing.push(b.id);continue}add(b,Math.round(Math.max(0,cents(b.amount)-paid)*rate),'outflow',b.due)}
 let cash=cents(opening);for(const r of rows){r.opening=cash/100;cash+=r.receipts-r.outflows;r.receipts/=100;r.outflows/=100;r.closing=cash/100}return {rows,missing,currency};
}
