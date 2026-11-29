import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs';
function fixture(){
 const invoice=(id,status='Sent',extra={})=>({id,status,contact:'c1',lines:[{qty:1,price:100}],date:'2026-09-01',due:'2026-09-10',...extra});
 const state={invoices:[invoice('partial','Partially paid'),invoice('draft','Draft'),invoice('void','Void'),invoice('legacy','Paid'),invoice('paidRecorded','paid'),invoice('future','Sent',{date:'2026-10-01'}),invoice('futurePayment')],payments:[{invoice:'partial',amount:40,date:'2026-09-02'},{invoice:'partial',amount:50,status:'Voided',date:'2026-09-02'},{invoice:'paidRecorded',amount:30,date:'2026-09-02'},{invoice:'futurePayment',amount:100,date:'2026-10-02'}],contacts:[{id:'c1',name:'Test Client',status:'Customer'}],tasks:[{id:'deleted',name:'Removed',due:'2026-09-01',deletedAt:'today'},{id:'done',name:'Completed',due:'2026-09-01',status:'Done'}],products:[],industryRecords:[]};
 const ctx=vm.createContext({state,window:{},document:{addEventListener(){}},t:String,money:n=>n,reportDate:()=> '2026-09-27',contact:()=>state.contacts[0],badge:s=>s,esc:String});
 const lines=fs.readFileSync('dist/app.js','utf8').split(/\r?\n/);
 for(const prefix of ['const total=','const sum=','const activeInvoice=','const validPayment=','const invoiceBalance='])vm.runInContext(lines.find(s=>s.startsWith(prefix)),ctx);
 for(const file of ['start-workflow.js','guardian-model.js','next-step.js','workflow-efficiency.js'])vm.runInContext(fs.readFileSync('dist/'+file,'utf8'),ctx);
 return ctx;
}
test('Today, Dashboard and Guardian agree on partial, voided, draft and future transactions',()=>{
 const ctx=fixture();
 const result=vm.runInContext(`({today:nextSteps().filter(x=>x.type==='payment'&&x.priority===0).map(x=>x.invoice).sort(),dashboard:state.invoices.filter(invoicePastDue).map(x=>x.id).sort(),guardian:window.nvGuardianModel(state,'2026-09-27').overdue.map(x=>x.id).sort(),totals:state.invoices.filter(invoicePastDue).map(d=>[d.id,invoiceBalance(d)]),guardianTotals:window.nvGuardianModel(state,'2026-09-27').overdue.map(d=>[d.id,d.balance]),deadlines:window.nvGuardianModel(state,'2026-09-27').deadlines})`,ctx);
 const plain=JSON.parse(JSON.stringify(result));
 assert.deepEqual(plain.today,plain.dashboard);assert.deepEqual(plain.guardian,plain.dashboard);assert.deepEqual(plain.totals,plain.guardianTotals);assert.deepEqual(plain.deadlines,[]);assert.deepEqual(plain.dashboard,['futurePayment','paidRecorded','partial']);
});
test('priorities start with three actions and expand without losing records',()=>{
 const ctx=fixture();ctx.items=Array.from({length:60},(_,i)=>({key:'invoice:'+i,type:'payment',priority:0,title:'Item '+i,detail:'$100',reason:'Overdue'}));
 let html=vm.runInContext('priorityPanel(items)',ctx);assert.equal((html.match(/class="todo"/g)||[]).length,3);assert.ok(html.includes('3 / 60'));
 vm.runInContext('priorityExpanded=true',ctx);html=vm.runInContext('priorityPanel(items)',ctx);assert.equal((html.match(/class="todo"/g)||[]).length,60);
});
