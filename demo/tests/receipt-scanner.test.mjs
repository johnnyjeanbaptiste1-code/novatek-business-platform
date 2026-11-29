import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
function receipt(){const c=vm.createContext({window:{},document:{addEventListener(){}}});vm.runInContext(readFileSync('dist/receipt-print.js','utf8'),c);return c.window.NovaTekReceipts}
test('partial payment receipt reconciles discount, tax and valid payments without relabeling currency',()=>{
 const r=receipt(),s={business:'Example',businessProfile:{currency:'EUR'},contacts:[{id:'c',name:'A < B'}],invoices:[{id:'i',contact:'c',discount:10,tax:7,lines:[{name:'Service',qty:2,price:50}]}],payments:[{id:'p',invoice:'i',amount:30},{id:'q',invoice:'i',amount:20},{invoice:'i',amount:800,status:'Failed'},{invoice:'i',amount:100,deletedAt:'x'}]};
 const m=r.paymentModel(s,s.payments[0]);assert.equal(m.total,96.3);assert.equal(m.tax,6.3);assert.equal(m.paid,50);assert.equal(m.balance,46.3);assert.equal(m.amount,30);assert.equal(m.currency,'USD');assert.equal(r.paymentModel(s,s.payments[2]),null);assert.equal(r.paymentModel(s,{amount:0}),null);
 s.payments.push({invoice:'i',amount:50});const over=r.paymentModel(s,s.payments[0]);assert.equal(over.credit,3.7);assert.equal(over.balance,0);
});
test('desktop and thermal documents isolate printable content and escape customer text',()=>{
 const r=receipt(),m={id:'p',business:'<img src=x onerror=alert(1)>',customer:'<script>bad()</script>',kind:'Sales receipt',currency:'USD',lines:[{name:'Very long product name '.repeat(20),qty:1,price:5,amount:5}],subtotal:5,tax:0,total:5,amount:5,hasInvoice:true};
 for(const [paper,width]of [['roll58',58],['roll80',80],['letter',216],['a4',210]]){const html=r.receiptDocument(m,paper,'fr',x=>x,'Consumer disclosure',true);assert.ok(html.includes('&lt;script&gt;'));assert.ok(!html.includes('<script>'));assert.ok(html.includes('Consumer disclosure'));assert.ok(html.includes('Fictional demo'));assert.ok(html.includes('overflow-wrap:anywhere'));assert.equal(r.papers[paper].width,width);assert.ok(!html.includes('sidebar'))}
});
test('branch receipt uses recorded sale cents and legal-entity currency, not current product price',()=>{
 const r=receipt(),m=r.branchModel({sales:[{id:'s',companyId:'co',branchId:'b',productId:'p',qty:2,net:2000,tax:140,total:2140,method:'Cash'}],companies:[{id:'co',name:'Company',currency:'CAD'}],branches:[{id:'b',name:'Branch'}],products:[{id:'p',name:'Item',price:999}]},'s');assert.equal(m.total,21.4);assert.equal(m.lines[0].price,10);assert.equal(m.currency,'CAD');assert.equal(m.branch,'Branch');
});
test('serial barcode framing handles split reads, CRLF, intentional repeated scans and overflow',()=>{
 const c=vm.createContext({window:{},document:{body:{},addEventListener(){}},MutationObserver:class{observe(){}}});vm.runInContext(readFileSync('dist/barcode-scanner.js','utf8'),c);const codes=[];let errors=0;const push=c.window.ScannerFramer(x=>codes.push(x),()=>errors++);
 push('0012');push('34\r');push('\n001234\n');push('a'.repeat(129));push('\rOK\n');assert.deepEqual(codes,['001234','001234','OK']);assert.equal(errors,1);
});
