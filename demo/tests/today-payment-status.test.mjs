import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
const source=readFileSync('dist/next-step.js','utf8');
test('Today keeps partial-payment and overdue status together without changing the amount',()=>{
 const invoices=[{id:'partial',contact:'c',status:'Partially paid',balance:63.6,due:'2000-01-01'},{id:'future',contact:'c',status:'Partially paid',balance:100,due:'2999-01-01'}];
 const c=vm.createContext({state:{invoices,contacts:[],industryRecords:[]},document:{addEventListener(){}},activeInvoice:()=>true,invoiceBalance:i=>i.balance,invoicePastDue:i=>i.due==='2000-01-01',contact:()=>({name:'Test'}),t:s=>s,money:String});
 vm.runInContext(source,c);const items=vm.runInContext('nextSteps()',c);
 assert.match(items[0].reason,/Partially paid · Overdue/);assert.match(items[0].detail,/63.6/);assert.doesNotMatch(items[1].reason,/Overdue/);
});
test('payment follow-up list excludes settled and deleted records',()=>{
 const invoices=[{id:'partial',contact:'c',balance:20},{id:'settled',contact:'c',balance:0},{id:'deleted',contact:'c',balance:20,deletedAt:'today'},{id:'other',contact:'x',balance:20}];let options;
 const panel={innerHTML:''};const c=vm.createContext({state:{invoices},document:{addEventListener(){}},$:s=>s==='#next-context'?panel:{value:s.includes('nextClient')?'c':'payment'},contact:()=>({id:'c',name:'Test'}),esc:String,activeInvoice:i=>!i.deletedAt,invoiceBalance:i=>i.balance,total:i=>i.balance,money:String,selectField:(label,name,values)=>{options=values;return ''}});
 vm.runInContext(source,c);vm.runInContext('updateNextContext()',c);assert.deepEqual(Array.from(options,x=>x[0]),['','partial']);
});
