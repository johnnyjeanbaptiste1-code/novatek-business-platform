// Explicitly authorized sandbox fixture for the two verified account acceptance test.
import {execFileSync} from 'node:child_process';
import {DatabaseSync} from 'node:sqlite';
const userId='bb6eba65-a676-41a5-af7a-2e07aeeaef84';
function api(parts,data={},suffix){const args=['--config','.env.stripe-cli.toml','--project-name','novatek-business-management',...parts];for(const [k,v] of Object.entries(data))args.push('-d',`${k}=${v}`);if(suffix)args.push('--idempotency','novatek-real-team-test-20260924:'+suffix);let raw;try{raw=execFileSync('./node_modules/@stripe/cli-win32-x64/bin/stripe.exe',args,{encoding:'utf8',windowsHide:true,stdio:['ignore','pipe','pipe'],timeout:30000})}catch{throw Error('Sandbox request failed')}const x=JSON.parse(raw);if(x.error||x.livemode===true)throw Error('Sandbox operation rejected');return x}
const who=api(['whoami','--format','json']);if(who.account_id!=='acct_1UEqbHPIBcPV4qmt'||who.mode!=='test')throw Error('Wrong account');
const db=new DatabaseSync('local-demo.sqlite');
const current=db.prepare('SELECT subscription_id,customer_id FROM novatek_subscriptions WHERE user_id=?').get(userId);
if(current?.subscription_id){console.log('Test subscription already mapped.');process.exit(0)}
const c=current?.customer_id?{id:current.customer_id}:api(['customers','create'],{name:'Fictional NovaTek team acceptance owner',payment_method:'pm_card_visa','invoice_settings[default_payment_method]':'pm_card_visa','metadata[application]':'novatek_business_management_qa'},'customer');
db.prepare('INSERT INTO novatek_subscriptions (user_id,customer_id,status) VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET customer_id=excluded.customer_id').run(userId,c.id,'none');
const sub=api(['subscriptions','create'],{customer:c.id,'items[0][price]':'price_1UJ0hBPIBcPV4qmtP5wkFuB2','metadata[application]':'novatek_business_management_qa','metadata[novatek_user]':userId,cancel_at_period_end:true},'subscription');
console.log(JSON.stringify({subscription:sub.id,customer:c.id,status:sub.status,sandbox:true,cancellationScheduled:sub.cancel_at_period_end}));db.close();
