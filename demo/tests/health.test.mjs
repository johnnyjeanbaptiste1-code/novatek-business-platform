import test from 'node:test';import assert from 'node:assert/strict';import {healthEndpoint} from '../worker/health.js';
const request=(method='GET')=>new Request('https://example.com/api/health',{method});
const db=last=>({prepare(q){return {async first(){return q==='SELECT 1 AS ok'?{ok:1}:last}}}});
test('health probe checks database and current scheduler without exposing operational data',async()=>{const r=await healthEndpoint(request(),{DB:db({status:'Completed',finished:1000000}),BACKGROUND_JOBS_ENABLED:'true'},1000000);assert.equal(r.status,200);assert.deepEqual(await r.json(),{status:'ok'});assert.equal(r.headers.get('Cache-Control'),'no-store')});
test('health probe reports outages and stale or failed jobs without leaking errors',async()=>{for(const env of [{},{DB:{prepare(){throw Error('secret connection detail')}}},{DB:db(null),BACKGROUND_JOBS_ENABLED:'true'},{DB:db({status:'Failed',finished:1000000}),BACKGROUND_JOBS_ENABLED:'true'},{DB:db({status:'Completed',finished:1}),BACKGROUND_JOBS_ENABLED:'true'}]){const r=await healthEndpoint(request(),env,1000000);assert.equal(r.status,503);assert.deepEqual(await r.json(),{status:'degraded'})}});
test('health HEAD is empty and mutation requests cannot start work',async()=>{assert.equal(await (await healthEndpoint(request('HEAD'),{DB:db(null)})).text(),'');assert.equal((await healthEndpoint(request('POST'),{})).status,405)});

test('separate operations probe catches unresolved incidents and stale backups without exposing details',async()=>{
 const now=200000000,req=new Request('https://example.com/api/operations-health');
 let incident=null,checked=now;
 const DB={prepare(q){return {async first(){if(q==='SELECT 1 AS ok')return {ok:1};if(q.includes('novatek_job_runs'))return {status:'Completed',finished:now};if(q.includes('novatek_operation_alerts'))return incident;return checked===null?null:{checked}}}}};
 const env={DB,BACKGROUND_JOBS_ENABLED:'true'};
 assert.equal((await healthEndpoint(req,env,now)).status,200);
 for(const id of ['billing','email','merchant-payments','backup']){incident={id,detail:'private@example.test'};const r=await healthEndpoint(req,env,now);assert.equal(r.status,503);assert.deepEqual(await r.json(),{status:'degraded'});assert.equal((await healthEndpoint(request(),env,now)).status,200)}
 incident=null;for(const time of [null,now-86400001,now+60001]){checked=time;assert.equal((await healthEndpoint(req,env,now)).status,503)}
 checked=now;assert.equal((await healthEndpoint(req,env,now)).status,200);
});
