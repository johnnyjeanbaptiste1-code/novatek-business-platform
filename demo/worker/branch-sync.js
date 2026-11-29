// Read-through master data: source IDs remain stable; historical transactions retain their snapshots.
export function synchronizeMasters(data,workspace,vendors){
 const d=structuredClone(data),products=workspace.products||[],suppliers=vendors.vendors||[];
 for(const p of d.products.filter(p=>p.sourceId))p.archived=true;
 for(const src of products.filter(p=>!p.deletedAt&&!p.launchExcluded)){
  const companyId=src.companyId||'main';if(!d.companies.some(c=>c.id===companyId))continue;
  let p=d.products.find(p=>p.sourceId===src.id&&p.companyId===companyId);
  if(!p){p={id:'catalog:'+src.id,sourceId:src.id,companyId};d.products.push(p)}
  Object.assign(p,{name:src.name,sku:src.sku||'CAT-'+src.id,barcode:src.barcode||'',category:src.category||'',reorderPoint:Number.isFinite(Number(src.reorderPoint))&&Number(src.reorderPoint)>=0?Number(src.reorderPoint):10,inventoryKind:src.inventoryKind==='Supply'?'Supply':'Product',unit:src.unit||'unit',type:src.type==='Service'?'Service':'Product',branchId:'',archived:false,managed:true});
  d.prices=d.prices.filter(x=>x.productId!==p.id);
  if(typeof src.price==='number'&&Number.isFinite(src.price)&&src.price>=0&&src.price<=1e9){const price=Math.round(src.price*100),tax=Number(src.taxPercent||0);if(Number.isFinite(tax)&&tax>=0&&tax<=100)d.prices.push({id:'catalog-price:'+src.id+':'+price+':'+tax,productId:p.id,companyId,price,taxPercent:tax,effective:'1970-01-01T00:00:00.000Z',managed:true})}
 }
 for(const s of d.suppliers.filter(s=>s.sourceId))s.archived=true;
 for(const s of suppliers.filter(s=>!s.deletedAt&&!['Inactive','Blacklisted'].includes(s.status))){const companyId=s.entityId||'main';if(!d.companies.some(c=>c.id===companyId))continue;let row=d.suppliers.find(x=>x.sourceId===s.id&&x.companyId===companyId);if(!row){row={id:'vendor:'+s.id,sourceId:s.id,companyId};d.suppliers.push(row)}Object.assign(row,{name:s.legalName,reference:s.code||'',managed:true,archived:false})}
 d.clients=(workspace.contacts||[]).filter(c=>!c.deletedAt&&!c.launchExcluded&&d.companies.some(e=>e.id===(c.companyId||'main'))).map(c=>({id:c.id,companyId:c.companyId||'main',name:c.name||'',company:c.company||'',email:c.email||'',phone:c.phone||'',address:c.address||'',status:c.status||'',branchIds:(d.assignments||[]).filter(a=>a.kind==='contacts'&&a.sourceId===c.id&&d.branches.some(b=>b.id===a.branchId&&b.companyId===(c.companyId||'main')&&!b.archived)).map(a=>a.branchId)}));
 d.clientContext=[];for(const kind of ['quotes','invoices','projects','onboardingPackages','tasks','messages'])for(const r of workspace[kind]||[]){const clientId=r.contact||(kind==='messages'?r.context?.recipient?.contactId:'');if(!r.deletedAt&&!r.launchExcluded&&d.clients.some(c=>c.id===clientId))d.clientContext.push({clientId,kind,id:r.id,companyId:r.companyId||d.clients.find(c=>c.id===clientId).companyId,branchIds:(d.assignments||[]).filter(a=>a.kind===(kind==='invoices'?'invoice':kind)&&a.sourceId===r.id).map(a=>a.branchId).concat(r.branchId?[r.branchId]:[]),name:String(r.name||r.title||r.subject||r.id),status:String(r.status||''),date:String(r.date||r.due||'')});}
 const main=d.companies.find(c=>c.id==='main');if(main&&main.name==='Main business'&&workspace.business)main.name=typeof workspace.business==='string'?workspace.business:workspace.business.name||main.name;
 return d;
}
