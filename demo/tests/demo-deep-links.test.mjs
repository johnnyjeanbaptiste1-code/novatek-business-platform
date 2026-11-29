import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {publicOfferingById} from '../dist/demo-offerings.js';

const source=readFileSync(new URL('../dist/workspace-entry.js',import.meta.url),'utf8').replaceAll('\r\n','\n');
const start=source.indexOf('const demoParams=');
const end=source.indexOf('}else{\n let tabAccount',start);
assert.ok(start>0&&end>start);
const entry=source.slice(start,end);
async function run(industry,view){
  const calls=[];
  const location={search:'?'+new URLSearchParams({demo:'1',industry,...(view?{view}:{})})};
  const context={URLSearchParams,location,DemoOfferings:{publicOfferingById},enableFictionalDemo(){},
    load:async()=>{location.search='?view=Today&demo=1';},
    window:{nvChooseDemo:id=>calls.push(['industry',id]),navigate:view=>calls.push(['view',view]),nvDemoGallery:()=>calls.push(['gallery']),nvMenuAllows:view=>['CRM','Quotes','Document checklist','Cases','Invoices','Reports','Business Guardian','More'].includes(view)}};
  await vm.runInNewContext('(async()=>{'+entry+'})()',context);
  return calls;
}
for(const [industry,view] of [['immigration','CRM'],['immigration','Quotes'],['immigration','Document checklist'],['immigration','Cases'],['services','Invoices'],['services','Reports'],['services','Business Guardian']]){
  test('industry link lands on '+view+' even if initial loading changes the URL',async()=>{
    assert.deepEqual(await run(industry,view),[['industry',industry],['view',view]]);
  });
}
test('industry-only link keeps the existing menu destination',async()=>assert.deepEqual(await run('services'),[['industry','services'],['view','More']]));
test('unsupported view falls back to the industry menu',async()=>assert.deepEqual(await run('services','Not a route'),[['industry','services'],['view','More']]));
test('private industry still opens public chooser',async()=>assert.deepEqual(await run('church','CRM'),[['gallery']]));
