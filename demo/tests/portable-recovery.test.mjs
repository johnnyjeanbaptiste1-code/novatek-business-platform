import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {DatabaseSync} from 'node:sqlite';
import {seal,unseal,to64} from '../worker/private-cases.js';import {capturePortableRecovery,portablePublicKey} from '../worker/portable-recovery.js';import {restorePortable} from '../recovery/portable-restore.mjs';
const pem=(type,der)=>`-----BEGIN ${type}-----\n${to64(new Uint8Array(der))}\n-----END ${type}-----`;
async function keys(bits=3072){const k=await crypto.subtle.generateKey({name:'RSA-OAEP',modulusLength:bits,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['encrypt','decrypt']);return {public:pem('PUBLIC KEY',await crypto.subtle.exportKey('spki',k.publicKey)),private:pem('PRIVATE KEY',await crypto.subtle.exportKey('pkcs8',k.privateKey))}}
test('portable backup restores private objects without exporting or changing production key',async()=>{
 const sql=new DatabaseSync(':memory:'),productionKey='ab'.repeat(32),context='owner:case',env={CASE_VAULT_KEY:productionKey};
 const original=await seal(env,{note:'Fictional private recovery fixture'},context),label=await seal(env,'Private sample',context+':label');
 sql.exec('CREATE TABLE novatek_private_cases(id TEXT PRIMARY KEY,owner TEXT,label TEXT,object_key TEXT)');sql.prepare('INSERT INTO novatek_private_cases VALUES (?,?,?,?)').run('case','owner',label,'object');
 env.CASE_FILES={get:async()=>({text:async()=>original})};env.DB={prepare(q){return {async all(){return {results:sql.prepare(q).all()}}}},async batch(s){return Promise.all(s.map(x=>x.all()))}};
 const k=await keys(),folder=fs.mkdtempSync(path.join(os.tmpdir(),'nv-portable-'));
 try{const envelope=await capturePortableRecovery(env,k.public),serialized=JSON.stringify(envelope);assert.ok(!serialized.includes(productionKey)&&!serialized.includes('Fictional private')&&!serialized.includes('novatek_private_cases'));
 const out=await restorePortable(envelope,k.private,path.join(folder,'restored'));assert.equal(out.encryptedObjectsVerified,true);assert.equal(out.databaseVerified,true);assert.equal(out.objects,1);assert.equal(out.fullHostingRecoveryVerified,false);
 assert.equal(sql.prepare('SELECT label FROM novatek_private_cases').get().label,label);assert.equal((await unseal(env,original,context)).note,'Fictional private recovery fixture');assert.equal(env.CASE_VAULT_KEY,productionKey);
 const restoredKey=fs.readFileSync(path.join(folder,'restored/restored-vault-key.txt'),'utf8');assert.notEqual(restoredKey,productionKey);
 const wrong=await keys();await assert.rejects(restorePortable(envelope,wrong.private,path.join(folder,'wrong')));assert.ok(!fs.existsSync(path.join(folder,'wrong')));
 const tampered=structuredClone(envelope),data=JSON.parse(tampered.payload);data.cipher=(data.cipher[0]==='A'?'B':'A')+data.cipher.slice(1);tampered.payload=JSON.stringify(data);await assert.rejects(restorePortable(tampered,k.private,path.join(folder,'tampered')));
 await assert.rejects(restorePortable(envelope,k.private,path.join(folder,'restored')),/exist/);
 }finally{sql.close();}
});
test('portable export rejects private, malformed and weak recipient keys before reading records',async()=>{const k=await keys(2048);await assert.rejects(portablePublicKey(k.public),/3072/);await assert.rejects(portablePublicKey(k.private),/public key/);await assert.rejects(capturePortableRecovery({},'bad key'),/public key/)});
