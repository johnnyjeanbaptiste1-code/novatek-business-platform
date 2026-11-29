import test from 'node:test';
import assert from 'node:assert/strict';
import {serviceRows,administrativeSummary} from '../dist/administrative-service-model.js';
test('service attention excludes deleted and other industries, and completed follow-ups',()=>{
 const records=[{id:'a',industry:'Immigration services',status:'Intake',due:'2026-10-10',followUp:'2026-10-11'}, {id:'b',industry:'Immigration services',status:'Complete',followUp:'2026-10-10'}, {id:'c',industry:'Retail'}, {id:'d',industry:'Immigration services',deletedAt:'now'}];
 const rows=serviceRows(records,{'a:0':true},['Intake','Client review'],'2026-10-11');
 assert.equal(rows.length,2);assert.equal(rows[0].followUpDue,true);assert.equal(rows[0].overdue,true);assert.deepEqual(rows[0].missing,['Client review']);assert.equal(rows[1].followUpDue,false);
});
test('summary preserves saved next action and distinguishes tracking from verification',()=>{
 const [row]=serviceRows([{id:'a',industry:'Immigration services',name:'Paperwork',client:'Sample',status:'Intake',nextAction:'Call client'}],{'a:0':true},['Intake'],'2026-10-11');
 assert.equal(row.nextAction,'Call client');assert.match(administrativeSummary(row),/Next action: Call client/);assert.match(administrativeSummary(row),/does not verify/);
});
