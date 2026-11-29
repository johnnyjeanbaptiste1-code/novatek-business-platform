export function intent(question='',answer='',guardian=''){
 const q=String(question||answer).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 if(/stock|inventory|inventaire|envante|inventario|supply|supplies|product|produit|pwodwi|producto/.test(q))return 'stock';
 if(guardian==='overdue'||/past.?due|overdue|owe|unpaid|impay|retard|anreta|dwe|vencid|deud|invoice|factur|fakti|payment|peman/.test(q))return 'overdue';
 if(guardian.startsWith('revenue')||/revenue|revenu|revni|ingreso|report|rapport|rapo/.test(q))return 'revenue';
 if(/meeting|appointment|rendez|randevou|cita|reunion/.test(q))return 'meeting';
 if(guardian==='deadlines'||/deadline|renew|echeance|delai|plazo/.test(q))return 'deadlines';
 if(/pipeline|deal|opportun|af[eè]|venta/.test(q))return 'pipeline';
 return 'general';
}
const options={
 overdue:[['overdue','Review past-due invoices'],['invoice','Open a source invoice'],['reminder','Prepare a payment reminder']],
 revenue:[['reports','Open financial reports'],['payments','Review recorded payments'],['invoices','Review all invoices']],
 stock:[['products','Review products and stock'],['branches','Check branch availability']],
 meeting:[['appointments','Open appointments'],['clients','Review client records'],['message','Prepare a message']],
 deadlines:[['work','Review tasks and deadlines'],['appointments','Open appointments']],
 pipeline:[['pipeline','Review opportunities'],['clients','Review client records'],['message','Prepare a message']],
 general:[['guardian','Open Business Guardian'],['clients','Review client records'],['reports','Open financial reports'],['message','Prepare a message']]
};
export function choices(kind){return [...(options[kind]||options.general),['guide','Guide me'],['note','Save an internal note']];}
export function invoiceIds(text,invoices){const tokens=new Set(String(text).split(/[\s(),]+/));return invoices.filter(d=>d.id&&tokens.has(d.id)).map(d=>d.id);}
export function sourceInvoices(reply,current){const ids=Array.isArray(reply.invoiceIds)?reply.invoiceIds:invoiceIds(reply.text,current);return current.filter(d=>ids.includes(d.id)&&!d.deletedAt);}
export function validateAction(kind,action,note=''){if(!choices(kind).some(([id])=>id===action))throw Error('Choose an action to continue.');if(String(note).length>1000)throw Error('Keep your note within 1,000 characters.');if(action==='note'&&!String(note).trim())throw Error('Enter a note to save.');return true;}
