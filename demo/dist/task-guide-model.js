// Guidance derives from the current workspace. It never changes business records.
export const goals=[
 {id:'quote',label:'Prepare a quote',route:'Quotes'},
 {id:'invoice',label:'Prepare an invoice',route:'Invoices'},
 {id:'documents',label:'Request missing documents',route:'Communications'},
 {id:'reminder',label:'Follow up on an unpaid invoice',route:'Communications'}
];
const live=r=>r&&!r.deletedAt&&!r.launchExcluded;
export function clients(state){return (state.contacts||[]).filter(live);}
export function catalog(state){return (state.products||[]).filter(p=>live(p)&&(!p.industry||p.industry===state.industry));}
export function openInvoices(state,clientId,balance){return (state.invoices||[]).filter(d=>live(d)&&d.contact===clientId&&!['draft','void','voided','cancelled','canceled','paid'].includes(String(d.status).toLowerCase())&&Number.isFinite(balance(d))&&balance(d)>0);}
export function start(state,{goal,clientId='',invoiceId='',id}){
 if(!goals.some(g=>g.id===goal)||!id)throw Error('Choose a goal to continue.');
 if(clientId&&!clients(state).some(c=>c.id===clientId))throw Error('Choose a current customer.');
 const kind=goal==='quote'?'quotes':goal==='invoice'?'invoices':'messages';
 return {version:1,id,goal,clientId,invoiceId,baseline:(state[kind]||[]).filter(r=>r.contact===clientId).map(r=>r.id)};
}
export function validSession(s){return s?.version===1&&goals.some(g=>g.id===s.goal)&&typeof s.id==='string'&&typeof s.clientId==='string'&&typeof s.invoiceId==='string'&&Array.isArray(s.baseline)&&s.baseline.every(x=>typeof x==='string');}
export function plan(state,session,{balance=()=>NaN,allowed=()=>false,canEdit=false}={}){
 if(!validSession(session))return null;
 const goal=goals.find(g=>g.id===session.goal),client=clients(state).find(c=>c.id===session.clientId),steps=[];
 const step=(id,label,done,route,help)=>{const s={id,label,done,route,help,blocked:!canEdit||!allowed(route)};steps.push(s);return s;};
 step('client','Choose a customer',!!client,'CRM','Select the customer this task belongs to.');
 if(['quote','invoice'].includes(goal.id)){
  step('catalog','Review products or services',catalog(state).length>0,'Products & services','Add a product or service with a reviewed price before preparing the document.');
  const kind=goal.id==='quote'?'quotes':'invoices';
  const record=client&&(state[kind]||[]).find(r=>live(r)&&r.contact===client.id&&!session.baseline.includes(r.id)&&!['void','voided','cancelled','canceled'].includes(String(r.status).toLowerCase()));
  const s=step('document',goal.label,!!record,goal.route,'Review items, prices and customer details, then save the draft.');s.record=record;s.kind=kind;
 }else{
  step('contact','Review contact details',!!(client&&(client.email||client.phone)),'CRM','Save an email address or phone number for this customer.');
  if(goal.id==='reminder'){
   const invoice=openInvoices(state,client?.id,balance).find(d=>d.id===session.invoiceId);
   const s=step('invoice','Choose an outstanding invoice',!!invoice,'Invoices','Select an unpaid invoice for this customer. Recheck its balance before following up.');s.record=invoice;
  }
  const record=client&&(state.messages||[]).find(r=>live(r)&&r.contact===client.id&&r.context?.taskGuideId===session.id);
  const s=step('message','Prepare and save the message',!!record,'Communications',goal.id==='documents'?'List the exact missing documents, review the draft and save it.':'Review the amount, recipient and wording, then save the reminder.');s.record=record;s.kind='messages';
 }
 const next=steps.find(s=>!s.done),result=steps.at(-1).record;
 return {goal,client,steps,next,result,complete:!next,done:steps.filter(s=>s.done).length,canEdit};
}
