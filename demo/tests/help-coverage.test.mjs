import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import vm from 'node:vm';
test('all top-level account and landing pages load help independently',()=>{
 for(const dir of ['dist','dist/landing'])for(const name of readdirSync(dir).filter(n=>n.endsWith('.html')&&n!=='best-immigration-engagement.html')){const html=readFileSync(dir+'/'+name,'utf8');assert.equal(html.split('src="/novatek-help-entry.js"').length-1,1,dir+'/'+name);}
 assert.ok(readFileSync('dist/sw.js','utf8').includes("'./novatek-help-entry.js'"));
 assert.ok(!readFileSync('dist/workspace-entry.js','utf8').includes('mountNovaTekHelp'));
});
test('help mounts without account state and preserves authorized navigation',()=>{
 let options,destination,chosen;
 const window={},context={window,document:{documentElement:{lang:'fr'}},location:{assign:x=>destination=x},mountNovaTekHelp:x=>options=x};
 vm.runInNewContext(readFileSync('dist/novatek-help-entry.js','utf8').replace(/^import .*$/m,''),context);
 assert.equal(options.language,'fr');options.navigate('CRM');assert.equal(destination,'/?view=CRM');
 window.navigate=x=>chosen=x;window.nvMenuAllows=()=>false;assert.equal(options.navigate('Billing'),false);assert.equal(chosen,undefined);
 window.nvMenuAllows=()=>true;assert.equal(options.navigate('CRM'),true);assert.equal(chosen,'CRM');
});
