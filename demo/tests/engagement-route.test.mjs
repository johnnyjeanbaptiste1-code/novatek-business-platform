import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import worker from '../dist/server/index.js';
test('engagement template aliases return the complete document without redirects or an assets binding',async()=>{
 const expected=fs.readFileSync('dist/landing/best-immigration-engagement.html','utf8');
 for(const path of ['/landing/best-immigration-engagement','/landing/best-immigration-engagement.html','/landing/best-immigration-engagement/']){
  const r=await worker.fetch(new Request('https://demo.example'+path),{});
  assert.equal(r.status,200);assert.equal(r.headers.get('location'),null);assert.match(r.headers.get('content-type'),/^text\/html/);assert.equal(await r.text(),expected);
 }
 assert.ok(expected.includes('window.print()'));assert.ok(expected.includes('/?view=Client%20onboarding'));
});
test('editable engagement download is complete and explicitly downloadable',async()=>{
 const r=await worker.fetch(new Request('https://demo.example/landing/Best-Immigration-Engagement.txt'),{});
 assert.equal(r.status,200);assert.match(r.headers.get('content-disposition'),/^attachment;/);assert.match(r.headers.get('content-type'),/^text\/plain/);assert.equal(await r.text(),fs.readFileSync('dist/landing/Best-Immigration-Engagement.txt','utf8'));
 const head=await worker.fetch(new Request('https://demo.example/landing/best-immigration-engagement',{method:'HEAD'}),{});assert.equal(head.status,200);assert.equal(await head.text(),'');
 const post=await worker.fetch(new Request('https://demo.example/landing/best-immigration-engagement',{method:'POST'}),{});assert.equal(post.status,405);
});
