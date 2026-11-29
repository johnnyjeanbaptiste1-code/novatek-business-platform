import {readFileSync,writeFileSync,existsSync,unlinkSync} from 'node:fs';
function edit(path,from,to){const s=readFileSync(path,'utf8');if(!s.includes(from))throw Error('Missing marker in '+path);writeFileSync(path,s.replace(from,to));}
edit('dist/app.js','enhanceInputPickers(title);','enhanceInputPickers(title);enhanceReviewActions(title);');
edit('dist/flow-workspace.js',"modal('Review workspace task',field(","modal('Review workspace task','<input type=\"hidden\" name=\"reviewTaskId\" value=\"'+esc(task.id)+'\">'+field(");
edit('dist/next-step.js','function nextStepReview(key){','function nextStepReview(key){if(key.startsWith(\'task:\')){flowReviewTask(\'workspace:\'+key.slice(5));return;}');
edit('dist/workspace-entry.js',"'next-step.js'","'review-actions.js','next-step.js'");
edit('dist/sw.js',"const FILES=[","const FILES=['./review-actions.js',");
edit('scripts/install-latest-tutorial.mjs',"['en','fr','ht']","['en','fr']");
let player=readFileSync('dist/tutorials/player.js','utf8');player=player.replace(/^ ht:\{.*\}\n/m,'').replace(" French or Haitian Creole."," or French.").replace("picker.insertAdjacentHTML('beforeend','<option value=\"ht\">Kreyòl ayisyen</option>');",'');
writeFileSync('dist/tutorials/player.js',player);
const chapters=JSON.parse(readFileSync('dist/tutorials/walkthrough-chapters.json','utf8'));delete chapters.ht;writeFileSync('dist/tutorials/walkthrough-chapters.json',JSON.stringify(chapters));
// Only remove the newly copied Creole public assets; original deliverables remain untouched.
for(const dir of ['dist/tutorials','dist/client/tutorials'])for(const file of ['walkthrough-ht.mp4','walkthrough-ht.txt','walkthrough-ht.vtt','voice-credits-ht.txt']){const path=dir+'/'+file;if(existsSync(path))unlinkSync(path);}
edit('scripts/install-latest-tutorial.mjs',"copyFileSync(`${source}/VOICE-CREDITS-HT.txt`,`${target}/voice-credits-ht.txt`);",'');
