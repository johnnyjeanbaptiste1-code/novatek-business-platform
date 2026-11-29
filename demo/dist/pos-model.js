import {restaurantDetails} from './restaurant-model.js';
// Amounts are integer minor units. Checkout is committed through the branch API once.
export function cartLines(data,branchId,lines,model,now=new Date().toISOString()){
 if(!Array.isArray(lines)||!lines.length||lines.length>100)throw Error('Add between 1 and 100 different items.');
 const branch=data.branches.find(b=>b.id===branchId&&!b.archived);if(!branch)throw Error('Choose an active branch.');
 const seen=new Set();
 return lines.map(l=>{
  if(seen.has(l.productId))throw Error('Combine repeated products into one quantity.');seen.add(l.productId);
  const product=data.products.find(p=>p.id===l.productId&&p.companyId===branch.companyId&&!p.archived&&(!p.branchId||p.branchId===branchId));
  if(!product)throw Error('An item is no longer available at this branch.');
  const qty=model.quantity(l.qty,product),price=model.priceFor(data,product.id,branchId,now);if(!price)throw Error('An item has no available price.');
  if(l.priceVersion&&l.priceVersion!==price.id)throw Error('Price changed. Refresh and review the cart.');
  const net=Number((BigInt(price.price)*BigInt(Math.round(qty*1000))+500n)/1000n),tax=Math.round(net*price.taxPercent/100);
  if(!Number.isSafeInteger(net+tax))throw Error('Amount is too large.');
  return {productId:product.id,name:product.name,note:String(l.note||'').trim().slice(0,300),unit:product.unit||'unit',qty,priceVersion:price.id,unitPrice:price.price,net,tax,total:net+tax};
 });
}
export const cartTotal=lines=>lines.reduce((n,l)=>n+l.total,0);
export function posOperation(data,action,p,actor,requestId,now,model){
 const branch=data.branches.find(b=>b.id===p.branchId&&!b.archived);
 if(!branch||!model.access(actor,branch.id)||!['Owner','Manager','Staff'].includes(actor.role))throw Error('No permission to use this register.');
 data.posTickets??=[];
 if(p.cartId&&!/^[a-zA-Z0-9_-]{8,100}$/.test(p.cartId))throw Error('Invalid cart identity.');
 const prior=p.ticketId?data.posTickets.find(r=>r.id===p.ticketId&&r.branchId===branch.id):null;
 if(p.ticketId&&(!prior||prior.status!=='Held'||prior.version!==p.ticketVersion))throw Error('This held cart changed or was already completed. Refresh before continuing.');
 if(action==='pos.cancel'){
  if(!prior)throw Error('Choose a held cart.');if(prior.kitchenStatus&&prior.kitchenStatus!=='New')throw Error('Prepared orders cannot be cancelled here. Complete payment or ask the owner to resolve the order.');prior.status='Cancelled';prior.version++;prior.updatedAt=now;return {data,target:prior.id};
 }
 if(!prior&&p.cartId&&data.posTickets.some(r=>r.id===p.cartId))throw Error('This cart was already saved. Refresh and review its receipt or held cart.');
 const lines=cartLines(data,branch.id,p.lines,model,now),total=cartTotal(lines);
 if(p.clientId&&!(data.clients||[]).some(c=>c.id===p.clientId&&c.companyId===branch.companyId&&(actor.role==='Owner'||c.branchIds.includes(branch.id))))throw Error('Choose a customer assigned to this branch.');
 const clean=s=>String(s||'').trim().slice(0,500);
 const row={id:prior?.id||p.cartId||crypto.randomUUID(),branchId:branch.id,companyId:branch.companyId,lines,total,...restaurantDetails(data,p,prior,branch,lines,model),clientId:p.clientId||'',label:clean(p.label)||'Walk-in customer',note:clean(p.note),createdBy:prior?.createdBy||actor.id,at:prior?.at||now,updatedAt:now,version:(prior?.version||0)+1};
 if(action==='pos.hold'){
  Object.assign(row,{status:'Held'});if(prior)Object.assign(prior,row);else data.posTickets.push(row);return {data,target:row.id};
 }
 if(action!=='pos.checkout')throw Error('Unknown register action.');
 if(p.paymentConfirmed!==true)throw Error('Confirm payment received before completing the sale.');
 if(!['Cash','External payment'].includes(p.method))throw Error('Choose cash or a completed external payment.');
 if(p.method==='External payment'&&!clean(p.reference))throw Error('Enter the completed payment provider reference.');
 if(!Number.isSafeInteger(p.expectedTotal)||p.expectedTotal!==total)throw Error('Cart total changed. Refresh and review before completing.');
 const tendered=p.method==='Cash'?Math.round(Number(p.tendered)*100):total;
 if(!Number.isSafeInteger(tendered)||tendered<total||tendered>1e11)throw Error('Cash received must cover the total.');
 // apply works on clones; any failure discards all lines, stock and journal changes.
 const saleIds=[];let result=data;if(prior)prior.status='Completing';
 for(const [i,line] of lines.entries()){
  const sale=model.apply(result,'sale.record',{branchId:branch.id,productId:line.productId,qty:line.qty,priceVersion:line.priceVersion,clientId:row.clientId,method:p.method,shiftId:p.shiftId||'',reference:clean(p.reference)||'POS '+row.id},actor,requestId.slice(0,75)+'-line-'+i,now);
  result=sale.data;saleIds.push(sale.target);
  Object.assign(result.sales.find(s=>s.id===sale.target),{posTicketId:row.id,productName:line.name});
 }
 Object.assign(row,{status:'Completed',saleIds,method:p.method,reference:clean(p.reference),tendered,change:tendered-total,completedAt:now});
 const index=result.posTickets.findIndex(r=>r.id===row.id);if(index>=0)result.posTickets[index]=row;else result.posTickets.push(row);
 return {data:result,target:row.id};
}
