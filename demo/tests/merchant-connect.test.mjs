import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {merchantConnectEndpoint,merchantSchema,connectConfig,oauthCredentialReady} from '../worker/merchant-connect.js';
const origin='https://demo.novatekbusinesssolutions.com',owner='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',other='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
async function fixture(fn){
 const sql=new DatabaseSync(':memory:'),oldFetch=global.fetch;let actor=owner,aal='aal2',exchanges=0,failExchange=false,grantMode=true,merchant='acct_merchant1';
 const DB={prepare(s){return{args:[],bind(...a){this.args=a;return this},async run(){return{meta:{changes:Number(sql.prepare(s).run(...this.args).changes)}}},async first(){return sql.prepare(s).get(...this.args)},async all(){return{results:sql.prepare(s).all(...this.args)}}}}};
 const env={DB,AUTH_MODE:'supabase',SUPABASE_URL:'https://fixture.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fixture',STRIPE_MODE:'live',STRIPE_ACCOUNT_ID:'acct_platform',STRIPE_RESTRICTED_KEY:'rk_live_fixture',STRIPE_CONNECT_CLIENT_ID:'ca_fixture',STRIPE_CONNECT_ORIGIN:origin,STRIPE_CONNECT_ENABLED:'true'};
 sql.exec('CREATE TABLE novatek_profiles(user_id TEXT PRIMARY KEY,data TEXT)');for(const id of [owner,other])sql.prepare('INSERT INTO novatek_profiles VALUES(?,?)').run(id,JSON.stringify({business:'Fictional '+id}));
 global.fetch=async url=>{assert.equal(String(url),'https://fixture.supabase.co/auth/v1/user');return Response.json({id:actor,email:actor+'@example.test',email_confirmed_at:'now',factors:[]})};
 const stripe={accounts:{retrieve:async id=>id?{id,business_profile:{name:'Fictional merchant'},country:'US',default_currency:'usd',charges_enabled:true,payouts_enabled:true,details_submitted:true}: {id:'acct_platform'}},oauth:{token:async params=>{if(params.code==='novatek_invalid_preflight')throw Object.assign(Error('Invalid code'),{type:'StripeInvalidGrantError'});exchanges++;if(failExchange)throw Error('Uncertain response');return {livemode:grantMode,scope:'read_write',stripe_user_id:merchant}}}};
 function call(path,body,extra={}){const jwt='e30.'+Buffer.from(JSON.stringify({aal})).toString('base64url')+'.x';return merchantConnectEndpoint(new Request(origin+'/api/merchant-payments/'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+jwt,Origin:origin,...(body?{'Content-Type':'application/json'}:{}),...extra},body:body?JSON.stringify(body):undefined}),env,{stripe})}
 async function start(){const r=await call('start',{reviewed:true});assert.equal(r.status,200);const u=new URL((await r.json()).url);return{state:u.searchParams.get('state'),cookie:r.headers.get('Set-Cookie').split(';')[0],u}}
 const cb=(s)=>call('callback?code=ac_fixture&state='+s.state,null,{Cookie:s.cookie});
 await merchantSchema(DB);
 try{await fn({sql,env,call,start,cb,actor:x=>actor=x,aal:x=>aal=x,stripe,get exchanges(){return exchanges},fail:()=>failExchange=true,mode:x=>grantMode=x,merchant:x=>merchant=x})}finally{global.fetch=oldFetch;sql.close()}
}
test('existing Stripe authorization is bound to owner, browser, mode and exact callback',()=>fixture(async f=>{
 const s=await f.start();assert.equal(s.u.origin,'https://connect.stripe.com');assert.equal(s.u.searchParams.get('redirect_uri'),origin+'/api/merchant-payments/callback');assert.equal(s.u.searchParams.get('scope'),'read_write');
 assert.equal(f.sql.prepare('SELECT state_hash FROM novatek_merchant_oauth').get().state_hash.includes(s.state),false);
 let r=await f.call('callback?code=ac_fixture&state='+s.state);assert.match(r.headers.get('location'),/invalid$/);assert.equal(f.exchanges,0);
 r=await f.cb(s);assert.match(r.headers.get('location'),/review$/);assert.equal(r.headers.get('referrer-policy'),'no-referrer');assert.equal(f.exchanges,1);
 let status=await(await f.call('status')).json();assert.equal(status.connected,false);assert.equal(status.pending.id,'acct_merchant1');
 f.actor(other);assert.equal((await f.call('confirm',{reviewed:true,reviewId:status.pending.reviewId})).status,409);assert.equal((await(await f.call('status')).json()).pending,null);
 f.actor(owner);assert.equal((await f.call('confirm',{reviewed:true,reviewId:status.pending.reviewId})).status,200);status=await(await f.call('status')).json();assert.equal(status.connected,true);assert.equal(status.verified,true);assert.equal(status.paymentProcessingEnabled,false);
 assert.match((await f.cb(s)).headers.get('location'),/expired$/);assert.equal(f.exchanges,1);
}));
test('replayed, expired and uncertain OAuth exchanges never call Stripe twice',()=>fixture(async f=>{
 const s=await f.start();f.fail();assert.match((await f.cb(s)).headers.get('location'),/failed$/);assert.match((await f.cb(s)).headers.get('location'),/expired$/);assert.equal(f.exchanges,1);
 const next=await f.start();f.sql.prepare('UPDATE novatek_merchant_oauth SET expires=0').run();assert.match((await f.cb(next)).headers.get('location'),/expired$/);assert.equal(f.exchanges,1);
}));
test('connection requires MFA, same origin, saved profile and explicit review',()=>fixture(async f=>{
 f.aal('aal1');assert.equal((await f.call('start',{reviewed:true})).status,403);f.aal('aal2');assert.equal((await f.call('start',{reviewed:true},{Origin:'https://attacker.test'})).status,403);assert.equal((await f.call('start',{})).status,400);
 f.sql.prepare('DELETE FROM novatek_profiles').run();assert.equal((await f.call('start',{reviewed:true})).status,403);assert.equal(f.exchanges,0);
}));
test('rejects wrong Stripe mode and platform billing account as merchant',()=>fixture(async f=>{
 const s=await f.start();f.mode(false);assert.match((await f.cb(s)).headers.get('location'),/failed$/);assert.equal((await(await f.call('status')).json()).pending,null);
 f.mode(true);f.merchant('acct_platform');assert.match((await f.cb(await f.start())).headers.get('location'),/failed$/);
}));
test('same merchant cannot be attached to two businesses and destination cannot silently change',()=>fixture(async f=>{
 await f.cb(await f.start());let s=await(await f.call('status')).json();await f.call('confirm',{reviewed:true,reviewId:s.pending.reviewId});assert.equal((await f.call('start',{reviewed:true})).status,409);
 f.actor(other);await f.cb(await f.start());s=await(await f.call('status')).json();assert.equal((await f.call('confirm',{reviewed:true,reviewId:s.pending.reviewId})).status,503);assert.equal(f.sql.prepare('SELECT COUNT(*) n FROM novatek_merchant_connections').get().n,1);
}));
test('bounded attempts and server configuration fail closed',()=>fixture(async f=>{
 for(let i=0;i<3;i++)await f.start();assert.equal((await f.call('start',{reviewed:true})).status,429);f.env.STRIPE_CONNECT_ENABLED='false';assert.equal((await f.call('start',{reviewed:true})).status,503);
 assert.equal(connectConfig({...f.env,STRIPE_CONNECT_ORIGIN:'http://evil.test'}).configured,false);assert.equal(connectConfig({...f.env,STRIPE_RESTRICTED_KEY:'rk_test_fixture'}).configured,false);
}));
test('revoked access cannot appear verified or payment ready',()=>fixture(async f=>{
 await f.cb(await f.start());const s=await(await f.call('status')).json();await f.call('confirm',{reviewed:true,reviewId:s.pending.reviewId});f.stripe.accounts.retrieve=async()=>{throw Error('Access revoked')};const d=await(await f.call('status')).json();assert.equal(d.verified,false);assert.equal(d.paymentProcessingEnabled,false);assert.ok(d.warning);
}));

test('server credential failure does not consume an owner connection attempt or expose secrets',()=>fixture(async f=>{
 const old=console.error,logs=[];console.error=(...args)=>logs.push(args.join(' '));
 try{f.stripe.oauth.token=async()=>{throw Object.assign(Error('Restricted key rk_live_PRIVATE cannot be used'),{type:'StripeInvalidClientError',statusCode:401})};
 const r=await f.call('start',{reviewed:true});assert.equal(r.status,503);assert.match((await r.json()).error,/server configuration/);
 assert.equal(f.sql.prepare('SELECT COUNT(*) n FROM novatek_merchant_oauth').get().n,0);
 assert.match(logs.join(' '),/restricted_key/);assert.doesNotMatch(logs.join(' '),/rk_live_PRIVATE/);
 }finally{console.error=old}
}));
test('preflight fails closed for unexpected success and network uncertainty',async()=>{
 await assert.rejects(()=>oauthCredentialReady({oauth:{token:async()=>({})}}),/unexpected response/);
 await assert.rejects(()=>oauthCredentialReady({oauth:{token:async()=>{throw Error('Network failed')}}}),/server configuration/);
});
test('OAuth preflight supplies the documented server-side client secret',async()=>{
 let received;
 await oauthCredentialReady({oauth:{token:async p=>{received=p;throw Object.assign(Error('Invalid code'),{type:'StripeInvalidGrantError'})}}},'rk_live_fixture');
 assert.equal(received.client_secret,'rk_live_fixture');assert.equal(received.code,'novatek_invalid_preflight');
});
test('dedicated OAuth secret stays separate from account and billing credential and out of browser responses',()=>fixture(async f=>{
 f.env.STRIPE_CONNECT_OAUTH_SECRET='sk_live_oauth_fixture';
 const c=connectConfig(f.env);assert.equal(c.key,'rk_live_fixture');assert.equal(c.oauthKey,'sk_live_oauth_fixture');
 const oldToken=f.stripe.oauth.token;let oauthCalls=0;
 f.stripe.oauth.token=async p=>{assert.equal(p.client_secret,'sk_live_oauth_fixture');oauthCalls++;return oldToken(p)};
 const s=await f.start();assert.doesNotMatch(s.u.href,/sk_live|rk_live/);await f.cb(s);
 const result=JSON.stringify(await(await f.call('status')).json());assert.doesNotMatch(result,/sk_live|rk_live|oauthKey|client_secret/);assert.equal(oauthCalls,2);
}));
