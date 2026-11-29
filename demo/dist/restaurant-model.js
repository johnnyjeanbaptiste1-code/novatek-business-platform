const fail=s=>{throw Error(s)},text=s=>String(s||'').trim().slice(0,300);
export const tableOccupied=(d,id,except='')=>(d.posTickets||[]).some(r=>r.id!==except&&r.tableId===id&&r.status!=='Cancelled'&&(r.status!=='Completed'||r.kitchenStatus&&r.kitchenStatus!=='Served'));
export function restaurantOperation(d,action,p,actor,now,model){
 const b=d.branches.find(b=>b.id===p.branchId&&!b.archived);if(!b||!model.access(actor,b.id)||!['Owner','Manager','Staff'].includes(actor.role))fail('Restaurant access denied.');
 d.restaurantTables??=[];
 if(action==='restaurant.table'){
  if(!['Owner','Manager'].includes(actor.role))fail('A manager must configure tables.');
  const old=p.id?d.restaurantTables.find(t=>t.id===p.id&&t.branchId===b.id):null;if(p.id&&!old)fail('Table not found.');
  const name=text(p.name),seats=Number(p.seats);if(!name||!Number.isInteger(seats)||seats<1||seats>50)fail('Name the table and choose 1 to 50 seats.');
  if(d.restaurantTables.some(t=>t.id!==p.id&&t.branchId===b.id&&!t.archived&&t.name.toLowerCase()===name.toLowerCase()))fail('This table name already exists.');
  if(old&&tableOccupied(d,old.id))fail('Finish the table order before changing this table.');
  const row={id:old?.id||crypto.randomUUID(),branchId:b.id,companyId:b.companyId,name,seats,archived:p.archived===true,updatedAt:now};if(old)Object.assign(old,row);else d.restaurantTables.push(row);return row.id;
 }
 const r=d.posTickets?.find(r=>r.id===p.ticketId&&r.branchId===b.id);if(!r||r.status==='Cancelled'||!r.kitchenStatus)fail('Kitchen order unavailable.');
 if(r.version!==p.ticketVersion)fail('Order changed. Refresh the kitchen board.');
 const next={New:'Preparing',Preparing:'Ready',Ready:'Served'}[r.kitchenStatus];if(p.status!==next)fail('Follow the next kitchen step.');
 r.kitchenStatus=next;r.version++;r.updatedAt=now;r.kitchenEvents??=[];r.kitchenEvents.push({status:next,at:now,actor:actor.id});return r.id;
}
export function restaurantDetails(d,p,prior,b,lines,model){
 const mode=prior?.diningMode||p.diningMode||'Retail';if(!['Retail','Dine-in','Takeaway'].includes(mode))fail('Choose retail, dine-in or takeaway.');
 const tableId=mode==='Dine-in'?(prior?.tableId||p.tableId||''):'';
 if(mode==='Dine-in'){
  if(!d.restaurantTables?.some(t=>t.id===tableId&&t.branchId===b.id&&!t.archived))fail('Choose an active table at this branch.');
  if(tableOccupied(d,tableId,prior?.id))fail('This table already has an open order.');
 }
 const sent=!!prior?.kitchenStatus||p.sendKitchen===true;
 if(sent&&mode==='Retail')fail('Choose dine-in or takeaway before sending to the kitchen.');
 if(prior?.kitchenStatus&&JSON.stringify(prior.lines.map(l=>[l.productId,l.qty,l.note]))!==JSON.stringify(lines.map(l=>[l.productId,l.qty,l.note])))fail('Kitchen items are already sent. Create a separate takeaway order for additional items.');
 if(sent)for(const l of lines){const pr=d.products.find(x=>x.id===l.productId);const own=(prior?.status==='Held'&&prior.kitchenStatus?prior.lines.find(x=>x.productId===l.productId)?.qty:0)||0;if(pr?.type==='Product'&&l.qty>model.stock(d,b.id,l.productId).available+own)fail('Insufficient stock for this kitchen order.');}
 return {diningMode:mode,tableId,kitchenStatus:prior?.kitchenStatus||(sent?'New':''),kitchenEvents:prior?.kitchenEvents||[]};
}
