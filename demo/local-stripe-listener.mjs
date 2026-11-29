import {spawn,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
const cli=fileURLToPath(new URL('./node_modules/@stripe/cli-win32-x64/bin/stripe.exe',import.meta.url));
const cliConfig=fileURLToPath(new URL('./.env.stripe-cli.toml',import.meta.url));
const cliProfile=['--config',cliConfig,'--project-name','novatek-business-management'];
export async function verifyCliSandbox(env,run=promisify(execFile)){
 const {stdout}=await run(cli,[...cliProfile,'whoami','--format','json'],{env,windowsHide:true,timeout:15000,maxBuffer:65536});
 let identity;try{identity=JSON.parse(stdout)}catch{throw Error('Could not verify the Stripe CLI account.')}
 if(identity.account_id!=='acct_1UEqbHPIBcPV4qmt'||identity.mode!=='test')throw Error('The Stripe CLI must use the NovaTek sandbox in test mode.');
}
export const billingEvents=['checkout.session.completed','checkout.session.async_payment_succeeded','checkout.session.async_payment_failed','customer.subscription.created','customer.subscription.updated','customer.subscription.deleted','invoice.paid','invoice.payment_failed','invoice.payment_action_required','invoice.finalization_failed'];
export function createWebhookListener(overrides,{launch=spawn,timeoutMs=25000,useCliLogin=false,verifyIdentity=verifyCliSandbox}={}){
 let child=null,status='disconnected',lastResponse=null;
 const clear=()=>{delete overrides.STRIPE_WEBHOOK_SECRET;status='disconnected'};
 function stop(){const previous=child;child=null;clear();previous?.kill()}
 return {stop,status:()=>({status,lastResponse}),async start(key){
  if(!/^rk_test_[A-Za-z0-9]{16,}$/.test(key||''))throw Error('Restricted sandbox key required.');
  stop();status='connecting';lastResponse=null;
  const childEnv={...process.env,STRIPE_DEVICE_NAME:'NovaTek-local-sandbox',STRIPE_CLI_TELEMETRY_OPTOUT:'1'};
  if(useCliLogin){delete childEnv.STRIPE_API_KEY;try{await verifyIdentity(childEnv)}catch{clear();throw Error('Stripe CLI sandbox authorization could not be verified. Reauthorize the NovaTek sandbox.')}}else childEnv.STRIPE_API_KEY=key;
  return new Promise((resolve,reject)=>{
   let settled=false,tail='';
   const fail=message=>{if(settled)return;settled=true;clearTimeout(timer);stop();reject(Error(message))};
   const timer=setTimeout(()=>fail('The Stripe event connection timed out. No checkout has been enabled.'),timeoutMs);
   // Key is supplied only in child memory, never command arguments or log files.
   try{child=launch(cli,[...(useCliLogin?cliProfile:[]),'listen','--events-from','@self','--color','off','--events',billingEvents.join(','),'--forward-to','http://127.0.0.1:4173/api/stripe/webhook'],{windowsHide:true,stdio:['ignore','pipe','pipe'],env:childEnv})}catch{fail('Could not start Stripe’s local event listener.');return};
   const current=child;
   const consume=chunk=>{
    if(child!==current)return;
    tail=(tail+chunk.toString()).slice(-8192);
    const secret=tail.match(/whsec_[A-Za-z0-9]+(?=[\s)>])/ );
    if(secret&&!settled){overrides.STRIPE_WEBHOOK_SECRET=secret[0];status='connected';settled=true;clearTimeout(timer);resolve(true)}
    const responses=[...tail.matchAll(/\[(\d{3})\]\s+POST/g)];if(responses.length)lastResponse=Number(responses.at(-1)[1]);
    if(!settled&&/more_permissions_required|permission|403/i.test(tail))fail('Stripe denied the CLI event connection. Its additional permission must be reviewed before continuing.');
    if(!settled&&/Invalid API Key|401/i.test(tail))fail('Stripe rejected the event connection credential.');
    // Retain only an incomplete trailing line, not event bodies or credentials.
    if(tail.includes('\n'))tail=tail.slice(tail.lastIndexOf('\n')+1);
   };
   current.stdout.on('data',consume);current.stderr.on('data',consume);
   current.once('error',()=>fail('Could not start Stripe’s local event listener.'));
   current.once('exit',()=>{if(child===current){child=null;clear();if(!settled)fail('Stripe’s local event listener stopped before connecting.')}});
  });
 }};
}
