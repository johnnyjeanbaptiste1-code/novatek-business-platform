import test from 'node:test';
import assert from 'node:assert/strict';
import {renamedFileName} from '../dist/file-name-model.js';
test('renaming keeps file types and supports multilingual labels',()=>{
 assert.equal(renamedFileName(' Marriage certificate ','scan.pdf'),'Marriage certificate.pdf');
 assert.equal(renamedFileName('Certificat de naissance.PDF','scan.pdf'),'Certificat de naissance.PDF');
 assert.equal(renamedFileName('Foto de José','photo.jpeg'),'Foto de José.jpeg');
 assert.equal(renamedFileName('contacts','list.csv'),'contacts.csv');
});
test('renaming rejects empty names, paths, control characters and excessive length',()=>{
 for(const name of ['', '  ', '..', '../file', 'folder\\file', 'file\nname', 'x'.repeat(161)])assert.throws(()=>renamedFileName(name,'old.pdf'));
 assert.throws(()=>renamedFileName('x'.repeat(118),'old.pdf',120));
});
