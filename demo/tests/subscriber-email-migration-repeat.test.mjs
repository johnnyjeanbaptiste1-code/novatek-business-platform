import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
test('subscriber email migration can resume without deleting existing delivery links',()=>{
  const db=new DatabaseSync(':memory:');
  const sql=readFileSync(new URL('../drizzle/0004_square_the_twelve.sql',import.meta.url),'utf8');
  db.exec(sql);
  db.prepare('INSERT INTO novatek_subscriber_email_links VALUES (?,?,?)').run('test-delivery','test-user',123);
  db.exec(sql);
  const row=db.prepare('SELECT * FROM novatek_subscriber_email_links').get();
  assert.equal(row.delivery_id,'test-delivery');assert.equal(row.user_id,'test-user');assert.equal(row.created,123);
  db.close();
});
