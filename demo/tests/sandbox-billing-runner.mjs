// Explicit opt-in integration QA. Uses approved CLI OAuth; no keys are read or logged.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {subscriptionStatus} from '../worker/subscriptions.js';
import catalog from '../worker/stripe-sandbox-prices.json' with {type:'json'};
const file='sandbox-billing-qa.json';
const state=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{run:'novatek-qa-20260924',results:[]};
const save=()=>writeFileSync(file,JSON.stringify(state,null,2));
function api(parts,data={},idem){const args=['--config','.env.stripe-cli.toml','--project-name','novatek-business-management',...parts];for(const [k,v] of Object.entries(data))args.push('-d',`${k}=${v}`);if(idem)args.push('--idempotency',state.run+':'+idem);let raw;try{raw=execFileSync('./node_modules/@stripe/cli-win32-x64/bin/stripe.exe',args,{encoding:'utf8',windowsHide:true,stdio:['ignore','pipe','pipe'],timeout:30000})}catch(e){throw Error('CLI request failed: '+parts.join(' '))}const x=JSON.parse(raw);if(x.error)throw Error(JSON.stringify(x.error));if(x.livemode===true)throw Error('Live mode rejected');return x;}
const identity=api(['whoami','--format','json']);if(identity.account_id!==catalog.account||identity.mode!=='test')throw Error('Wrong sandbox');
const stage=process.argv[2];
if(stage==='local-status'){
 const db=new DatabaseSync('local-demo.sqlite');
 const adapter={prepare(sql){return {args:[],bind(...args){this.args=args;return this},async run(){return {meta:{changes:Number(db.prepare(sql).run(...this.args).changes)}}},async first(){return db.prepare(sql).get(...this.args)}}}};
 const result=await subscriptionStatus(adapter,state.run);
 db.close();
 const expected=process.argv[3];
 if(expected&&result.status!==expected)throw Error('Local webhook status mismatch: '+JSON.stringify(result));
 if(result.active!==(expected==='active'))throw Error('Unexpected paid-access state');
 if(process.argv[4]&&result.seats!==Number(process.argv[4]))throw Error('Seat allowance mismatch');
 state.results.push({case:'local-webhook-'+expected,...result});save();console.log(JSON.stringify(result));
}
if(stage==='portal'){
 const data={'features[subscription_update][enabled]':true,'features[subscription_update][default_allowed_updates][0]':'price','features[subscription_update][proration_behavior]':'always_invoice'};
 const groups=[...new Set(catalog.prices.map(p=>p.product))];groups.forEach((product,i)=>{data[`features[subscription_update][products][${i}][product]`]=product;catalog.prices.filter(p=>p.product===product).forEach((p,j)=>data[`features[subscription_update][products][${i}][prices][${j}]`]=p.id)});
 const p=api(['billing_portal','configurations','update','bpc_1UJIKHPIBcPV4qmtIJtHGrYY'],data,'portal-plan-changes');
 state.portal={id:p.id,updates:p.features.subscription_update};save();console.log('Portal plan switching enabled for eight approved sandbox prices.');
}
if(stage==='create'){
 if(!state.clock){state.clock=api(['test_helpers','test_clocks','create'],{frozen_time:Math.floor(Date.now()/1000),name:'NovaTek isolated renewal QA'},'clock').id;save()}
 if(!state.customer){state.customer=api(['customers','create'],{name:'Fictional NovaTek Billing QA',test_clock:state.clock,payment_method:'pm_card_visa','invoice_settings[default_payment_method]':'pm_card_visa','metadata[application]':'novatek_business_management_qa'},'customer').id;save()}
 const db=new DatabaseSync('local-demo.sqlite');db.prepare('INSERT OR IGNORE INTO novatek_subscriptions (user_id,customer_id,status) VALUES (?,?,?)').run(state.run,state.customer,'none');db.close();
 if(!state.sub){const s=api(['subscriptions','create'],{customer:state.customer,'items[0][price]':catalog.prices[0].id,'metadata[application]':'novatek_business_management_qa'},'subscription');state.sub=s.id;state.firstEnd=s.items.data[0].current_period_end;state.results.push({case:'initial',status:s.status,invoice:s.latest_invoice});save()}
 console.log(JSON.stringify({clock:state.clock,subscription:state.sub,firstEnd:state.firstEnd}));
}
if(stage==='advance'){
 const clock=api(['test_helpers','test_clocks','retrieve',state.clock]);if(clock.status!=='ready')throw Error('Clock is still advancing');
 const target=Number(process.argv[3]||state.firstEnd+7200);api(['test_helpers','test_clocks','advance',state.clock],{frozen_time:target},'advance-'+target);console.log('Clock advance requested: '+target);
}
if(stage==='status'){
 const clock=api(['test_helpers','test_clocks','retrieve',state.clock]);const sub=api(['subscriptions','retrieve',state.sub]);const invoices=api(['invoices','list'],{customer:state.customer,limit:10});
 const result={clockStatus:clock.status,time:clock.frozen_time,subscription:sub.status,end:sub.items.data[0].current_period_end,invoices:invoices.data.map(i=>({id:i.id,status:i.status,paid:i.amount_paid,due:i.amount_due,reason:i.billing_reason}))};state.latest=result;save();console.log(JSON.stringify(result));
}
if(stage==='fail-next'){
 const pm=api(['payment_methods','attach','pm_card_chargeCustomerFail'],{customer:state.customer},'decline-method');
 api(['subscriptions','update',state.sub],{default_payment_method:pm.id},'decline-next');
 const s=api(['subscriptions','retrieve',state.sub]);state.failureEnd=s.items.data[0].current_period_end;save();
 console.log(JSON.stringify({failureEnd:state.failureEnd}));
}
if(stage==='recover'){
 const pm=api(['payment_methods','attach','pm_card_visa'],{customer:state.customer},'recovery-method');
 api(['subscriptions','update',state.sub],{default_payment_method:pm.id},'recover-default');
 const sub=api(['subscriptions','retrieve',state.sub]);const i=api(['invoices','pay',sub.latest_invoice],{payment_method:pm.id},'recover-invoice');
 state.results.push({case:'recovery',invoice:i.id,status:i.status,paid:i.amount_paid});save();console.log(JSON.stringify(state.results.at(-1)));
}
if(stage==='team-year'){
 const sub=api(['subscriptions','retrieve',state.sub]);
 const s=api(['subscriptions','update',state.sub],{'items[0][id]':sub.items.data[0].id,'items[0][price]':catalog.prices.find(p=>p.lookupKey==='novatek_team_year_v1').id,proration_behavior:'always_invoice',payment_behavior:'error_if_incomplete'},'team-year-change');
 state.results.push({case:'team-year-change',status:s.status,price:s.items.data[0].price.id,invoice:s.latest_invoice});save();console.log(JSON.stringify(state.results.at(-1)));
}
