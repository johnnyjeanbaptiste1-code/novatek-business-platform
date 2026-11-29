import {readFileSync,writeFileSync,copyFileSync} from 'node:fs';
const source='../deliverables/ui-motion-tutorials',target='dist/tutorials';
const chapters={};
for(const lang of ['en','fr']){
 copyFileSync(`${source}/NovaTek-UI-Walkthrough-${lang.toUpperCase()}.mp4`,`${target}/walkthrough-${lang}.mp4`);
 copyFileSync(`${source}/script-${lang}.txt`,`${target}/walkthrough-${lang}.txt`);
 const srt=readFileSync(`${source}/NovaTek-${lang}.srt`,'utf8');
 writeFileSync(`${target}/walkthrough-${lang}.vtt`,'WEBVTT\n\n'+srt.replace(/(\d\d:\d\d:\d\d),(\d{3})/g,'$1.$2'));
 const blocks=readFileSync(`${source}/script-${lang}.txt`,'utf8').trim().split(/\r?\n\s*\r?\n/);
 const cues=[...srt.matchAll(/(\d\d):(\d\d):(\d\d),(\d{3}) -->/g)];
 chapters[lang]=blocks.map((b,i)=>({title:b.split(/\r?\n/)[0],text:b.split(/\r?\n/).slice(1).join(' '),start:+cues[i][1]*3600 + +cues[i][2]*60 + +cues[i][3] + +cues[i][4]/1000}));
}
writeFileSync(`${target}/walkthrough-chapters.json`,JSON.stringify(chapters));
copyFileSync(`${source}/VOICE-CREDITS.txt`,`${target}/voice-credits.txt`);

let app=readFileSync('dist/app.js','utf8');
const marker='</header><div class="content"><div class="breadcrumb">';
if(!app.includes(marker))throw Error('Workspace header marker missing');
app=app.replace(marker,'</header><div class="content"><aside class="tutorial-banner" aria-label="'+"${t('Video tutorial')}"+'"><span><strong>'+"${t('See NovaTek in action')}"+'</strong><small>'+"${t('Step-by-step video with voiceover')}"+'</small></span><a class="tutorial-button" href="/tutorials/?lang='+"${encodeURIComponent(state.lang)}"+'&amp;return='+"${encodeURIComponent(page)}${window.nvDemoOnly?'&amp;demo=1':''}"+'"><span aria-hidden="true">▶</span> '+"${t('Watch tutorial')}"+'</a></aside><div class="breadcrumb">');
writeFileSync('dist/app.js',app);
for(const file of ['dist/sw.js','dist/offline.js'])writeFileSync(file,readFileSync(file,'utf8').replaceAll('novatek-shell-v96','novatek-shell-v97'));
