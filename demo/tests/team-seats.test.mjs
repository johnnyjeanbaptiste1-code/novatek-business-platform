import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {seatSummary,reserveSeat,revokeSeat,teamSeats} from '../worker/team-seats.js';
import {billingSchema} from '../worker/subscriptions.js';
function db(){const d=new DatabaseSync(':memory:');return {prepare(sql){return {args:[],bind(...args){this.args=args;return this},async run(){return {meta:{changes:Number(d.prepare(sql).run(...this.args).changes)}}},async first(){return d.prepare(sql).get(...this.args)}}}}}
test('ten-seat plan counts owner and atomically caps concurrent reservations at nine',async()=>{
 const d=db();const results=await Promise.all(Array.from({length:20},(_,i)=>reserveSeat(d,'owner',`person${i}@example.com`,10)));
 assert.equal(results.filter(r=>r.created).length,9);
 assert.equal((await seatSummary(d,'owner',10)).used,10);
});
test('duplicate reservations, unrelated owners, expiry and revocation are handled without granting access',async()=>{
 const d=db(),now=1000;
 const first=await reserveSeat(d,'a','test@example.com',3,now);
 assert.equal((await reserveSeat(d,'a','test@example.com',3,now)).created,false);
 assert.equal((await seatSummary(d,'b',3,now)).reservations.length,0);
 assert.equal(await revokeSeat(d,'b',first.summary.reservations[0].id),false);
 assert.equal(await revokeSeat(d,'a',first.summary.reservations[0].id),true);
 assert.equal((await reserveSeat(d,'a','test@example.com',3,now)).created,true);
 const expired=await seatSummary(d,'a',3,now+7*86400000);
 assert.equal(expired.used,1);assert.equal(expired.accessEnabled,false);
});
test('downgrades preserve reservations but block additions; owner capacity is exempt',async()=>{
 const d=db();await reserveSeat(d,'a','one@example.com',3);await reserveSeat(d,'a','two@example.com',3);
 assert.equal((await seatSummary(d,'a',1)).overLimit,true);
 assert.equal((await reserveSeat(d,'a','three@example.com',1)).created,false);
 assert.equal((await reserveSeat(d,'a','three@example.com',null)).created,true);
});
test('authenticated route ignores client owner/limit claims and expires paid capacity',async()=>{
 const original=globalThis.fetch,id='11111111-1111-4111-8111-111111111111';
 globalThis.fetch=async()=>new Response(JSON.stringify({id,email:'owner@example.com',email_confirmed_at:'2026-01-01'}));
 try{
 const env={DB:db(),AUTH_MODE:'supabase',SUPABASE_URL:'https://testing.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fixture'};
 const req=(body,origin='https://preview.example')=>new Request('https://preview.example/api/team/seats',{method:'POST',headers:{Authorization:'Bearer fixture','Content-Type':'application/json',Origin:origin},body:JSON.stringify(body)});
 const body={action:'reserve',email:'new@example.com',owner_id:'someone-else',limit:100};
 assert.equal((await teamSeats(req(body),env)).status,409);
 assert.equal((await teamSeats(req(body,'https://foreign.example'),env)).status,403);
 await billingSchema(env.DB);
 await env.DB.prepare('INSERT INTO novatek_subscriptions (user_id,status,plan,period_end) VALUES (?,?,?,?)').bind(id,'active','team',Math.floor(Date.now()/1000)+3600).run();
 assert.equal((await teamSeats(req(body),env)).status,201);
 assert.equal((await seatSummary(env.DB,'someone-else',10)).used,1);
 await env.DB.prepare('UPDATE novatek_subscriptions SET status=? WHERE user_id=?').bind('past_due',id).run();
 assert.equal((await teamSeats(req({...body,email:'second@example.com'}),env)).status,409);
 assert.equal((await teamSeats(new Request('https://preview.example/api/team/seats'),env)).status,401);
 }finally{globalThis.fetch=original}
});

test('team directory reads current branch grants and revocation without copying roles',async()=>{
 const d=db(),reserved=await reserveSeat(d,'owner','member@example.test',null),seat=reserved.summary.reservations[0].id;
 await d.prepare('INSERT INTO novatek_viewer_invites(seat_id,token_hash,accepted_user) VALUES (?,?,?)').bind(seat,'hash','member').run();
 const payload={branches:[{id:'a',companyId:'main',name:'Fort Lauderdale'},{id:'b',companyId:'other',name:'Other'}],grants:[{member:'member',role:'Manager',branchIds:['a'],crossStock:false}]};
 await d.prepare('INSERT INTO novatek_branch_store(owner,revision,data) VALUES (?,0,?)').bind('owner',JSON.stringify(payload)).run();
 let summary=await seatSummary(d,'owner',null);assert.equal(summary.reservations[0].access.role,'Manager');assert.equal(summary.reservations[0].access.scope,'Fort Lauderdale');assert.equal(summary.reservations[0].access.branches.length,1);
 assert.equal((await seatSummary(d,'different-owner',null)).reservations.length,0);
 payload.grants[0].role='Revoked';await d.prepare('UPDATE novatek_branch_store SET data=? WHERE owner=?').bind(JSON.stringify(payload),'owner').run();
 summary=await seatSummary(d,'owner',null);assert.equal(summary.reservations[0].access.role,'Revoked');
 await revokeSeat(d,'owner',seat);assert.equal((await seatSummary(d,'owner',null)).reservations.length,0);
});
