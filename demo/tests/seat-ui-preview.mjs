// Isolated, loopback-only fictional UI fixture. Never included in production builds.
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {seatSummary,reserveSeat,revokeSeat} from '../worker/team-seats.js';
const db=new DatabaseSync(':memory:');
const DB={prepare(sql){return {args:[],bind(...args){this.args=args;return this},async first(){return db.prepare(sql).get(...this.args)},async run(){return {meta:{changes:Number(db.prepare(sql).run(...this.args).changes)}}}}}};
for(let i=1;i<=8;i++)await reserveSeat(DB,'fictional-owner',`fixture${i}@example.test`,10);
http.createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://127.0.0.1:4175');
 if(url.pathname==='/api/team/seats'){
 let result;
 if(req.method==='POST'){
 if(req.headers.origin!=='http://127.0.0.1:4175'){res.writeHead(403);return res.end()}
 const chunks=[];for await(const c of req)chunks.push(c);const body=JSON.parse(Buffer.concat(chunks));
 if(body.action==='reserve'){const r=await reserveSeat(DB,'fictional-owner',String(body.email).trim().toLowerCase(),10);if(!r.created){res.writeHead(409,{'Content-Type':'application/json'});return res.end(JSON.stringify({error:'Seat limit reached.'}))}result=r.summary}
 else if(body.action==='revoke'){await revokeSeat(DB,'fictional-owner',body.id);result=await seatSummary(DB,'fictional-owner',10)}
 }else result=await seatSummary(DB,'fictional-owner',10);
 res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify(result));
 }
 if(['/style.css','/team-seats.js'].includes(url.pathname)){res.writeHead(200,{'Content-Type':url.pathname.endsWith('.js')?'text/javascript':'text/css'});return res.end(await readFile('dist'+url.pathname))}
 res.writeHead(200,{'Content-Type':'text/html'});res.end(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NovaTek seat reservation test</title><link rel="stylesheet" href="/style.css"><main style="max-width:720px;margin:40px auto;padding:20px"><h1>Team reservation test</h1><p>Fictional data only. Separate from your business and billing account.</p><div id="fixture"></div></main><script>window.nvAuthHeaders=async()=>({});</script><script src="/team-seats.js"></script><script>document.getElementById('fixture').innerHTML=teamSeatPanel();</script></html>`);
 }catch{res.writeHead(500);res.end('Fixture error')}}).listen(4175,'127.0.0.1',()=>console.log('Fictional seat UI fixture: http://127.0.0.1:4175'));
