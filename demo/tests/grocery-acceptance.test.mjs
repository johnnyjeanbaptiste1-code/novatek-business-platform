import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {empty,apply,stock,report,visible} from '../dist/branch-model.js';
test('fictional grocery acceptance: cash sale, receipt, stock, accounts, transfer, supplier return and access',()=>{
 let data=empty();const owner={id:'owner',role:'Owner'};data.companies=[{id:'grocery',name:'Fictional Grocery QA',currency:'USD'}];
 const run=(action,payload,actor=owner,id=crypto.randomUUID())=>{const r=apply(data,action,payload,actor,id,'2026-09-30T12:00:00Z');data=r.data;return r.target};
 const a=run('branch.save',{companyId:'grocery',name:'Fictional Main',code:'QA1'}),b=run('branch.save',{companyId:'grocery',name:'Fictional North',code:'QA2'});
 const rice=run('product.save',{companyId:'grocery',name:'Fictional rice bag',sku:'QA-RICE',price:5,taxPercent:0});
 run('stock.opening',{branchId:a,productId:rice,qty:20,unitCost:3});
 const cashier={id:'cashier',role:'Staff',branchIds:[a]},manager={id:'manager',role:'Manager',branchIds:[b]};
 const shift=run('shift.open',{branchId:a,register:'Main register',opening:50},cashier);
 const payload={branchId:a,productId:rice,qty:2,method:'Cash',shiftId:shift,priceVersion:data.prices[0].id};
 const sale=run('sale.record',payload,cashier,'qa-sale-once');run('sale.record',payload,cashier,'qa-sale-once');
 assert.equal(data.sales.length,1);assert.equal(stock(data,a,rice).qty,18);
 const ctx=vm.createContext({window:{},document:{addEventListener(){}}});vm.runInContext(readFileSync('dist/receipt-print.js','utf8'),ctx);
 const receipt=ctx.window.NovaTekReceipts.branchModel(data,sale);assert.equal(receipt.total,10);assert.equal(receipt.currency,'USD');
 for(const paper of ['roll58','roll80','letter'])assert.ok(ctx.window.NovaTekReceipts.receiptDocument(receipt,paper,'en',x=>x,'',true).includes('Fictional rice bag'));
 const totals=report(data,a);assert.equal(totals.revenue,1000);assert.equal(totals.cost,600);assert.equal(totals.profit,400);assert.equal(Object.values(totals.balances).reduce((a,b)=>a+b,0),0);
 run('shift.close',{id:shift,counted:60},cashier);assert.equal(data.shifts[0].variance,0);
 const transfer=run('transfer.create',{from:a,to:b,productId:rice,qty:3});run('transfer.approve',{id:transfer});run('transfer.ship',{id:transfer});run('transfer.receive',{id:transfer},manager,'qa-receive-once');run('transfer.receive',{id:transfer},manager,'qa-receive-once');
 assert.equal(stock(data,a,rice).qty,15);assert.equal(stock(data,b,rice).qty,3);assert.equal(report(data).revenue,1000);
 assert.equal(visible(data,cashier).stockView.find(x=>x.branchId===b&&x.productId===rice).available,3);
 assert.throws(()=>run('sale.record',{...payload,branchId:b},cashier),/denied|access/i);
 const supplier=run('supplier.save',{companyId:'grocery',name:'Fictional Supplier'});const order=run('order.create',{branchId:b,productId:rice,supplierId:supplier,qty:4,unitCost:3});run('order.receive',{id:order,qty:4});run('order.return',{id:order,qty:1});assert.equal(stock(data,b,rice).qty,6);assert.equal(report(data,b).balances['Accounts payable'],-900);
});

