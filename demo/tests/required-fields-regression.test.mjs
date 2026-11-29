import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
test('repeated form mutations preserve translated accessible field names',()=>{
 const attrs={'aria-label':'Cantidad de la línea 1'};
 const input={labels:[],getAttribute:k=>attrs[k],setAttribute:(k,v)=>attrs[k]=v};
 let observer;
 const document={body:{},querySelectorAll:s=>s==='form'?[]:[input]};
 vm.runInNewContext(readFileSync(new URL('../dist/required-fields.js',import.meta.url),'utf8'),{document,MutationObserver:class{constructor(fn){observer=fn}observe(){}}});
 observer();attrs['aria-label']='Quantité de la ligne 1';observer();observer();
 assert.equal(attrs['aria-label'],'Quantité de la ligne 1');
 assert.equal(attrs['aria-required'],'true');
});
