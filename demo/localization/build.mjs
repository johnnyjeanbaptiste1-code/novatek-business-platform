import {readFileSync,writeFileSync} from 'node:fs';
const entries={};
for(const line of readFileSync('localization/ui.tsv','utf8').trim().split(/\r?\n/)){
 const parts=line.split('|');if(parts.length!==4||parts.some(p=>!p.trim()))throw Error('Incomplete translation: '+parts[0]);
 const [key,fr,ht,es]=parts;entries[key]={fr,ht,es};
}
let source=readFileSync('dist/workflow-language.js','utf8');
source=source.replace(/\/\/ BEGIN EXTENDED TRANSLATIONS[\s\S]*?\/\/ END EXTENDED TRANSLATIONS\n?/,'');
source=source.replace('window.nvTranslate=',`// BEGIN EXTENDED TRANSLATIONS\nObject.assign(window.nvUiDictionary,${JSON.stringify(entries)});\n// END EXTENDED TRANSLATIONS\nwindow.nvTranslate=`);
writeFileSync('dist/workflow-language.js',source);console.log(Object.keys(entries).length+' translated interface strings compiled.');
