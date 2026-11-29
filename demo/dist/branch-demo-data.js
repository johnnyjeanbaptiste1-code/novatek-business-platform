// Fictional fixtures only. No network, account lookup, real contacts or cloud writes.
export function createBranchDemo(M,clock=new Date()){
 const now=new Date(clock),date=n=>new Date(now.getTime()+n*86400000).toISOString(),owner={id:'fictional-owner',role:'Owner'};
 let d=M.empty(),seq=0;d.companies=[{id:'main',name:'NovaTek Demonstration Group',currency:'USD'}];
 const run=(action,p,at=date(-1),actor=owner)=>{const r=M.apply(d,action,p,actor,'fictional-operation-'+(++seq),at);d=r.data;return r.target};
 const names=['Central Office','Miami Service Center','Orlando Business Hub','Tampa Commerce Office','Port-au-Prince Office','Cap-Haïtien Office'],regions=['Lauderdale Lakes, FL','Miami, FL','Orlando, FL','Tampa, FL','Port-au-Prince, Haiti','Cap-Haïtien, Haiti'];
 const staff=['Camille Laurent','David Moreau','Elena Pierre','Gabriel Martin','Sofia Duval','Marc Joseph','Nadia Charles','Lucas Baptiste','Maya Noel','Samuel Louis','Chloe Bernard','Daniel Rene','Amelie Augustin','Leo Desir','Mia Francois','Raphael Simon','Clara Michel','Theo Jean'];
 const catalog=[['Office starter kit','Product',85,40,'Office supplies'],['Desktop barcode scanner','Product',129,65,'Equipment'],['Document organizer pack','Product',24,9,'Office supplies'],['Shipping supplies bundle','Product',48,18,'Shipping'],['Business administration session','Service',125,0,'Business support'],['Document organization session','Service',180,0,'Document preparation'],['Translation preparation package','Service',95,0,'Language services'],['Business startup checklist','Service',250,0,'Business startup'],['Bookkeeping review session','Service',175,0,'Accounting support'],['Tax document organization','Service',150,0,'Tax preparation support'],['Website maintenance package','Service',220,0,'IT services'],['Customer onboarding package','Service',110,0,'Client services']];
 const products=catalog.map(([name,type,price,cost,category],i)=>({id:run('product.save',{companyId:'main',name:name+' (Demo)',sku:'DEMO-'+(101+i),barcode:'DEMO'+(10001+i),type,price,taxPercent:type==='Product'?6:0,category,unit:type==='Product'?'unit':'session'},date(-200)),cost}));
 const suppliers=['Blue Palm Office Supply','Cedar Grove Technology','Coral Ridge Distribution','Maple Harbor Services'].map((name,i)=>run('supplier.save',{companyId:'main',name:name+' (Fictional)',reference:'SUP-DEMO-'+(i+1)},date(-199)));
 const branches=names.map((name,i)=>run('branch.setup',{companyId:'main',name,code:['HQ','MIA','ORL','TPA','PAP','CAP'][i],region:regions[i],address:(100+i*10)+' Example Avenue, '+regions[i]+' · fictional address',contact:staff[i*3],email:'office'+(i+1)+'@example.test',phone:'+1 202 555 '+String(110+i).padStart(4,'0'),timeZone:i<4?'America/New_York':'America/Port-au-Prince',warehouse:'Stockroom '+(i+1),registers:'Front desk, Service desk',productIds:products.map(p=>p.id),openingCash:2000+i*250,openingReceivable:850+i*175,openingPayable:450+i*80},date(-190)));
 d.demoMembers=staff.map((name,i)=>({id:'fictional-member-'+i,name,email:name.toLowerCase().replace(' ','.')+'@example.test'}));
 d.demoMembers.forEach((m,i)=>run('grant.save',{member:m.id,role:['Manager','Staff','Accountant'][i%3],branchIds:[branches[Math.floor(i/3)]],crossStock:i%3===0},date(-189)));
 const first=['Jacques','Sofia','Nadia','Olivier','Isabelle','Antoine','Elena','Mateo','Camille','Gabriel','Lina','Noah'],last=['Laurent','Moreau','Pierre','Duval','Charles','Baptiste'];
 d.clients=branches.flatMap((branchId,b)=>first.map((name,i)=>({id:'fictional-client-'+b+'-'+i,companyId:'main',branchIds:[branchId],name:name+' '+last[(b+i)%last.length]+' (Demo)',company:['Palm','Cedar','Harbor','Maple','Coral','Sunrise'][b]+' '+['Studio','Consulting','Trading','Design','Logistics','Market','Services','Cafe','Technology','Workshop','Boutique','Agency'][i]+' (Fictional)',email:'client'+(b*12+i+1)+'@example.test',phone:'+1 202 555 '+String(100+b*12+i).padStart(4,'0'),address:(200+i)+' Example Lane, '+regions[b]+' · fictional',status:['Active','Active','New','Follow-up'][i%4],language:['English','Français','Kreyòl','Español'][i%4]})));
 d.assignments=d.clients.map(c=>({key:'contacts:'+c.id,kind:'contacts',sourceId:c.id,companyId:'main',branchId:c.branchIds[0],at:date(-180)}));
 d.clientContext=[];
 const templates=[['New customer welcome','Onboarding','Review contact information\nPrepare scope and quote\nSchedule welcome call'],['Service delivery checklist','Service delivery','Confirm requirements\nPrepare deliverables\nRequest customer feedback'],['Weekly branch review','General tasks','Review open tasks\nReconcile recorded sales\nCheck stock and purchasing']].map(([name,kind,steps])=>run('template.save',{companyId:'main',name,kind,steps},date(-180)));
 branches.forEach((branchId,b)=>{
  for(const p of products.slice(0,4))run('stock.opening',{branchId,productId:p.id,qty:45+b*5,unitCost:p.cost},date(-179));
  const shift=run('shift.open',{branchId,register:'Front desk',opening:1000},date(-178));
  for(let month=0;month<6;month++)for(let week=0;week<4;week++){
   const at=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-5+month,Math.min(2+week*7,month===5?Math.max(1,now.getUTCDate()-1):25),12)).toISOString();
   const p=products[(month*4+week+b)%products.length],client=d.clients.find(c=>c.id==='fictional-client-'+b+'-'+((month*4+week)%12));
   const saleId=run('sale.record',{branchId,productId:p.id,clientId:client.id,qty:1+(month+b+week)%3,priceVersion:M.priceFor(d,p.id,branchId,at).id,method:week%2?'External payment':'Cash',shiftId:shift,reference:'DEMO-RECEIPT-'+b+'-'+month+'-'+week},at);
   d.clientContext.push({clientId:client.id,companyId:'main',branchIds:[branchId],kind:'payments',id:saleId,name:'Demo receipt '+(month*4+week+1),status:'Recorded'});
   if(week===0)run('expense.record',{branchId,amount:180+b*25+month*15,description:'Fictional monthly office and operating expenses'},at);
  }
  const old=d.shifts.find(s=>s.id===shift);run('shift.close',{id:shift,counted:(old.opening+old.cashSales-old.cashExpenses)/100},date(-1));
  run('shift.open',{branchId,register:'Service desk',opening:450+b*50},date(0));
  const manager={id:d.demoMembers[b*3].id,role:'Manager',branchIds:[branchId]};
  const order=run('order.create',{branchId,productId:products[b%4].id,supplierId:suppliers[b%4],qty:30,unitCost:products[b%4].cost,reference:'PO-DEMO-'+(100+b)},date(-9));run('order.receive',{id:order,qty:20},date(-5));
  run('order.create',{branchId,productId:products[(b+1)%4].id,supplierId:suppliers[(b+1)%4],qty:25,unitCost:products[(b+1)%4].cost,reference:'PO-DEMO-'+(200+b)},date(-2),manager);
  for(let j=0;j<4;j++)run('coordination.save',{branchId,name:['Review customer documents','Confirm service appointment','Prepare client follow-up','Complete weekly reconciliation'][j],detail:'Demo checklist for '+names[b]+'. Confirm the next step with the assigned teammate.',due:date(j-2).slice(0,10),status:['Open','In progress','Blocked','Done'][j],assignee:d.demoMembers[b*3+(j%2)].id},date(-3));
  run('template.apply',{branchId,templateId:templates[b%3],clientId:'fictional-client-'+b+'-9',reference:'JOB-DEMO-'+(b+1),due:date(3+b).slice(0,10)},date(-1));
  run('request.create',{branchId,kind:b%2?'Discount':'Price change',productId:products[4+b%4].id,amount:b%2?15:135,reason:'Fictional local promotion for returning customers'},date(-1),manager);
  const past=run('request.create',{branchId,kind:'Refund',saleId:d.sales.find(s=>s.branchId===branchId).id,amount:5,reason:'Fictional customer service adjustment'},date(-3));run('request.review',{id:past,decision:b%2?'Rejected':'Approved',note:'Demo review only. No funds are sent.'},date(-2));
  d.clientContext.push({clientId:'fictional-client-'+b+'-9',companyId:'main',branchIds:[branchId],kind:'projects',id:'PROJECT-DEMO-'+b,name:'Customer service package',status:'In progress'});
 });
 branches.forEach((from,i)=>{const transfer=run('transfer.create',{from,to:branches[(i+1)%6],productId:products[i%4].id,qty:5+i,reference:'TRANSFER-DEMO-'+(i+1)},date(-4));if(i%4>0)run('transfer.approve',{id:transfer},date(-3));if(i%4>1)run('transfer.ship',{id:transfer},date(-2));if(i%4>2)run('transfer.receive',{id:transfer},date(-1));const handoff=run('handoff.create',{from,to:branches[(i+1)%6],clientId:'fictional-client-'+i+'-0',nextStep:'Confirm the customer request and schedule the next service appointment.',due:date(2+i).slice(0,10)},date(-2));if(i===4)run('handoff.accept',{id:handoff},date(-1));if(i===5)run('handoff.reject',{id:handoff},date(-1));});
 d.events.sort((a,b)=>a.at.localeCompare(b.at));d.demoVersion=2;d.demoGeneratedAt=now.toISOString();
 d.demoExisting=branches.map((b,i)=>({kind:['quotes','invoices','contacts'][i%3],name:['Service proposal','Outstanding invoice','New prospect'][i%3]+' DEMO-'+(301+i),status:'Unassigned',companyId:'main'}));
 d.demoDevices=branches.map((branchId,i)=>({branchId,name:['Front-desk laptop','Manager tablet','Reception desktop','Sales phone','Service laptop','Back-office desktop'][i],status:i===4?'Pending':i===5?'Needs review':'Synchronized',records:i===4?3:i===5?1:12+i,last:date(i===4?-1:0)}));
 return seedBranchOrderDemo(M,d,clock);
}

// Migrate fictional workspaces once, preserving their existing transactions and edits.
export function seedBranchOrderDemo(M,source,clock=new Date()){
 if(source?.demoVersion!==2||!Array.isArray(source.demoMembers)||source.demoCustomerOrdersVersion===1)return source;
 let d=source;const actor={id:'fictional-owner',role:'Owner'},branches=d.branches.filter(b=>b.companyId==='main'&&!b.archived),products=d.products.filter(p=>p.companyId==='main'&&p.type==='Product'&&!p.archived);
 if(branches.length<2||!products.length)return source;
 for(let i=0;i<Math.min(6,branches.length);i++){
  const request=branches[i],stock=branches[(i+1)%branches.length],client=d.clients.find(c=>c.companyId==='main'&&c.branchIds.includes(request.id)),product=[...products.slice(i%products.length),...products.slice(0,i%products.length)].find(p=>!p.branchId&&M.stock(d,stock.id,p.id).available>=i%3+1&&M.priceFor(d,p.id,stock.id,new Date(clock).toISOString()));
  if(!client||!product)continue;
  const mode=['Pickup at this store','Pickup at another location','Delivery'][i%3],at=new Date(new Date(clock).getTime()-(6-i)*3600000).toISOString();
  const result=M.apply(d,'customer.create',{branchId:request.id,clientId:client.id,productId:product.id,sourceBranchId:stock.id,qty:i%3+1,fulfillmentMode:mode,fulfillmentBranchId:mode==='Pickup at another location'?stock.id:request.id,deliveryAddress:client.address,deliveryFee:mode==='Delivery'?12.5:0,deliveryInstructions:mode==='Delivery'?'Fictional delivery — call the customer before arrival.':'',deliveryTaxPercent:0},actor,'fictional-customer-order-v1-'+i,at);d=result.data;
  if(i%2===1)d=M.apply(d,'customer.reserve',{id:result.target},actor,'fictional-customer-reserve-v1-'+i,at).data;
 }
 d.demoCustomerOrdersVersion=1;return d;
}
