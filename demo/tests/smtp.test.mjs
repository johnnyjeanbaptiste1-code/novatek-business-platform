import test from 'node:test';
import assert from 'node:assert/strict';
import {smtpTransport,localEmail} from '../local-email.mjs';
import {DatabaseSync} from 'node:sqlite';
import {deliverySchema,processOutbox} from '../worker/message-delivery.js';
function db(){const d=new DatabaseSync(':memory:');d.exec("CREATE TABLE novatek_profiles(user_id TEXT PRIMARY KEY,data TEXT);INSERT INTO novatek_profiles VALUES ('u','{\"email\":\"business@example.test\"}');");return {prepare(sql){return {args:[],bind(...args){this.args=args;return this},async run(){return {meta:{changes:Number(d.prepare(sql).run(...this.args).changes)}}},async first(){return d.prepare(sql).get(...this.args)}}}}}
test('IONOS transport requires encryption and sends only text with stable message ID',async()=>{
 let config,mail;const smtp=smtpTransport('fake-test-password',options=>{config=options;return {verify:async()=>true,sendMail:async m=>{mail=m;return {accepted:[m.to],rejected:[],messageId:m.messageId}}}});
 await smtp.verify();const result=await smtp.send({id:'one',recipient:'test@example.test',subject:'Test',body:'Bonjour',replyTo:'office@example.test'});
 assert.equal(config.host,'smtp.ionos.com');assert.equal(config.requireTLS,true);assert.equal(config.tls.rejectUnauthorized,true);assert.equal(config.debug,false);assert.equal(config.disableFileAccess,true);assert.equal(config.disableUrlAccess,true);
 assert.equal(mail.text,'Bonjour');assert.equal(mail.replyTo,'office@example.test');assert.equal(mail.messageId,'<novatek-one@novatekbusinesssolutions.com>');assert.equal(result.id,mail.messageId);
});
test('SMTP outbox is claimed once and server acceptance is not labeled delivered',async()=>{
 const DB=db();await deliverySchema(DB);await DB.prepare('INSERT INTO novatek_delivery(id,user_id,fingerprint,recipient,subject,body,status,due,created) VALUES (?,?,?,?,?,?,?,?,?)').bind('smtp-one','u','f','test@example.test','Test','Hello','queued',1,1).run();let sends=0;
 const env={METERED_OWNER_TEST_ENABLED:'true',NOVATEK_OWNER_USER_ID:'u',DB,EMAIL_DELIVERY_ENABLED:'true',EMAIL_FROM:'info@novatekbusinesssolutions.com',EMAIL_TEST_RECIPIENTS:'test@example.test',SEND_EMAIL:async()=>{sends++;return {id:'smtp-id'}}};
 await Promise.all([processOutbox(env),processOutbox(env)]);assert.equal(sends,1);assert.equal((await DB.prepare('SELECT status FROM novatek_delivery').first()).status,'accepted');
});
test('local setup rejects cross-origin and wrong-token attempts before reading credentials',async()=>{
 const setup=localEmail(db());let called=false,status;
 const res={writeHead(s){status=s},end(){}};
 const req={url:'/local-email-connect',method:'POST',socket:{remoteAddress:'127.0.0.1'},headers:{host:'127.0.0.1:4173',origin:'https://foreign.example','content-type':'application/json','x-setup-token':setup.url.split('#')[1]},async *[Symbol.asyncIterator](){called=true;yield '{}'}};
 await setup.handle(req,res);assert.equal(status,403);assert.equal(called,false);
 req.headers.origin='http://127.0.0.1:4173';req.headers['x-setup-token']='bad';await setup.handle(req,res);assert.equal(status,403);assert.equal(called,false);
});
test('setup verifies once without sending or queuing a paid test',async()=>{
 let verifies=0,sends=0;const setup=localEmail(db(),{create:()=>({verify:async()=>{verifies++},send:async()=>{sends++;return {id:'test-id'}}})});
 let result;const res={writeHead(){},end(body){result=JSON.parse(body)}};
 const req={url:'/local-email-connect',method:'POST',socket:{remoteAddress:'127.0.0.1'},headers:{host:'127.0.0.1:4173',origin:'http://127.0.0.1:4173','content-type':'application/json','x-setup-token':setup.url.split('#')[1]},async *[Symbol.asyncIterator](){yield '{"password":"fake-only"}'}};
 await setup.handle(req,res);assert.equal(result.connected,true);assert.match(result.message,/disabled/);await setup.handle(req,res);assert.equal(verifies,1);assert.equal(sends,0);assert.equal(JSON.stringify(setup.overrides).includes('fake-only'),false);
});
