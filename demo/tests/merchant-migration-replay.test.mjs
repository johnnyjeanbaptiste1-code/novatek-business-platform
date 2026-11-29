import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
const migration=readFileSync(new URL('../drizzle/0005_exotic_thunderbolts.sql',import.meta.url),'utf8');
test('merchant migration safely adopts runtime-created tables and preserves connected accounts',()=>{
 const db=new DatabaseSync(':memory:');
 db.exec('CREATE TABLE novatek_merchant_connections(owner TEXT PRIMARY KEY,account TEXT NOT NULL UNIQUE,mode TEXT NOT NULL,business TEXT NOT NULL,status TEXT NOT NULL,created INTEGER NOT NULL,checked INTEGER NOT NULL); CREATE TABLE novatek_merchant_oauth(state_hash TEXT PRIMARY KEY,owner TEXT NOT NULL,browser_hash TEXT NOT NULL,mode TEXT NOT NULL,created INTEGER NOT NULL,expires INTEGER NOT NULL,used INTEGER NOT NULL DEFAULT 0,account TEXT,business TEXT);');
 db.prepare('INSERT INTO novatek_merchant_connections VALUES (?,?,?,?,?,?,?)').run('fictional-owner','acct_fictional','live','Fictional business','connected',1,2);
 db.prepare('INSERT INTO novatek_merchant_oauth VALUES (?,?,?,?,?,?,?,?,?)').run('test-state','fictional-owner','test-browser','live',1,2,1,'acct_fictional','Fictional business');
 const before=db.prepare('SELECT * FROM novatek_merchant_connections').all(),oauth=db.prepare('SELECT * FROM novatek_merchant_oauth').all();db.exec(migration);db.exec(migration);
 assert.deepEqual(db.prepare('SELECT * FROM novatek_merchant_connections').all(),before);assert.deepEqual(db.prepare('SELECT * FROM novatek_merchant_oauth').all(),oauth);
 assert.throws(()=>db.prepare('INSERT INTO novatek_merchant_connections VALUES (?,?,?,?,?,?,?)').run('another-owner','acct_fictional','live','Fictional','connected',1,2),/UNIQUE/);db.close();
});
test('merchant migration still initializes an empty database',()=>{const db=new DatabaseSync(':memory:');db.exec(migration);assert.equal(db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name IN ('novatek_merchant_connections','novatek_merchant_oauth')").get().n,2);db.close()});
