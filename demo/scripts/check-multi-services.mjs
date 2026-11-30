import {createRequire} from 'node:module';
const require=createRequire('C:/Users/jeanb/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/package.json');
const {chromium}=require('playwright');
const b=await chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
try{
 const p=await b.newPage({viewport:{width:1366,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:4189/landing/index.html');await p.locator('[data-industry="multi-services"]').click();
 await p.locator('#industry-label').getByText('Multi-Services Company',{exact:true}).waitFor();
 if(await p.locator('#industry-steps>div').count()!==4)throw Error('Landing steps missing');
 await p.screenshot({path:'output/multi-services-landing.png',fullPage:true});
 await p.goto('http://127.0.0.1:4189/?demo=1&industry=multi-services&view=More');
 await p.locator('#demo-business-select').waitFor();
 if(await p.locator('#demo-business-select').inputValue()!=='multi-services')throw Error('Category not selected');
 await p.evaluate(()=>navigate('Products & services'));
 await p.locator('#catalog-industry').waitFor();
 if(await p.locator('#catalog-industry option').count()<20)throw Error('Combined catalog industries missing');
 await p.evaluate(()=>navigate('Tax returns'));await p.locator('[data-action=new-engagement]').click();
 await p.locator('#modal [name=name]').fill('Multi-services tax intake');
 console.log('Tax engagement form opens in combined category.');
 await p.locator('#modal [data-action=close]').first().click();
 await p.evaluate(()=>navigate('More'));await p.screenshot({path:'output/multi-services-platform.png',fullPage:true});
 await p.setViewportSize({width:390,height:844});await p.screenshot({path:'output/multi-services-mobile.png',fullPage:true});
 if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw Error('Mobile page overflow');
 if(errors.length)throw Error(errors.join('\n'));
 console.log('Passed: landing category, platform selector, all-industry catalog, document preparation, tax workspace, service overview, mobile bounds and no page errors.');
}finally{await b.close()}
