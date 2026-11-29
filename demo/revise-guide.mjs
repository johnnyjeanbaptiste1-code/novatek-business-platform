import fs from 'node:fs';
const path='dist/user-guide.js';
let source=fs.readFileSync(path,'utf8');
const additions=JSON.parse(fs.readFileSync('guide-revision.json','utf8'));
const labels={en:['Updated September 26, 2026','Watch the animated tutorial · English / French'],fr:['Mis à jour le 26 septembre 2026','Voir le tutoriel animé · français / anglais'],ht:['Mizajou 26 septanm 2026','Gade leson anime a · anglè / franse'],es:['Actualizado el 26 de septiembre de 2026','Ver el tutorial animado · inglés / francés']};
let block='// Guide revision: navigation and workflows verified against the current source.\n';
for(const lang of Object.keys(additions)){
 const topics=additions[lang];
 block+=`guideCopy.${lang}.topics[4]=${JSON.stringify(topics[3])};\n`;
 block+=`guideCopy.${lang}.topics.push(...${JSON.stringify(topics.filter((_,i)=>i!==3))});\n`;
 block+=`Object.assign(guideCopy.${lang},${JSON.stringify({updated:labels[lang][0],tutorial:labels[lang][1]})});\n`;
}
source=source.replace("Object.assign(guideCopy.en,{jump:",block+"Object.assign(guideCopy.en,{jump:");
source=source.replace('${esc(c.intro)}</p>','${esc(c.intro)}</p><p class="guide-revision">${esc(c.updated)}</p>');
source=source.replace("${lang==='fr'?'Voir le tutoriel animé · français / anglais':'Watch the animated tutorial · English / French'}",'${esc(c.tutorial)}');
fs.writeFileSync(path,source);
let tests=fs.readFileSync('tests/user-guide.test.mjs','utf8').replaceAll('topics.length,11','topics.length,17').replaceAll('.length,11)', '.length,17)').replace('i<11','i<17');
fs.writeFileSync('tests/user-guide.test.mjs',tests);
const sw=fs.readFileSync('dist/sw.js','utf8').replace('novatek-shell-v81','novatek-shell-v82');
fs.writeFileSync('dist/sw.js',sw);
// Standalone review uses the same content and interactions, without modifying live records.
fs.mkdirSync('output/user-guide-review',{recursive:true});
fs.copyFileSync(path,'output/user-guide-review/user-guide.js');
fs.copyFileSync('dist/user-guide.css','output/user-guide-review/user-guide.css');
fs.writeFileSync('output/user-guide-review/index.html',`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NovaTek User Guide — review</title><link rel="stylesheet" href="user-guide.css"><style>body{font-family:Arial,sans-serif;background:#f5f8fc;margin:0;padding:24px}input,select,button{font:inherit;padding:10px;border:1px solid #b7ccdf;border-radius:8px}button,a{cursor:pointer}a{color:#174c7d}</style><main id="guide"></main><script>const state={lang:'en'};function esc(s){return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')}function renderPage(){document.getElementById('guide').innerHTML=userGuideView();document.documentElement.lang=guideChosenLanguage()}document.addEventListener('click',e=>{const b=e.target.closest('[data-nav]');if(b)window.open('https://demo.novatekbusinesssolutions.com/?view='+encodeURIComponent(b.dataset.nav),'_blank','noopener')});</script><script src="user-guide.js"></script><script>renderPage();document.querySelector('a[href^="/tutorials/"]').href='https://demo.novatekbusinesssolutions.com/tutorials/?lang=en&demo=1';</script></html>`);
