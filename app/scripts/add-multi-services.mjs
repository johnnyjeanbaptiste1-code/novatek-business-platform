import fs from 'node:fs';
const file='app/landing-document.ts',source=fs.readFileSync(file,'utf8');
let html=JSON.parse(source.replace(/^export default\s+/,'').trim().replace(/;$/,''));
if(!html.includes('data-industry="multi-services"')){
 const marker='<div class="industry-panel"';
 const pos=html.indexOf(marker);if(pos<0)throw Error('Industry panel missing');
 const before=html.slice(0,pos),at=before.lastIndexOf('</div>');
 html=before.slice(0,at)+'<button role="tab" aria-selected="false" data-industry="multi-services">Multi-Services Company</button>'+before.slice(at)+html.slice(pos);
 html=html.replace('const industries={',`const industries={"multi-services":["Multi-Services Company","Many services. One connected business.",["Customers & intake","Documents & appointments","Projects & inventory","POS & invoicing","Accounting & reports","Communications & team"],["Organize customers and service lines","Choose from all industry catalogs","Coordinate paperwork and delivery","Track payments and business performance"]],`);
 if(!html.includes('"multi-services":['))throw Error('Industry data missing');
 fs.writeFileSync(file,'export default '+JSON.stringify(html)+';\n');
}
console.log('Public landing page now includes Multi-Services Company.');
