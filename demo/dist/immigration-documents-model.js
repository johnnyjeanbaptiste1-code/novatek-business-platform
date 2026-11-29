export const documentTypes=['Identity document','Driver’s license','Green card','Passport','Birth certificate','Marriage certificate','Tax / income document','Address evidence','Client intake','Other document'];
export const documentLimit=2*1024*1024;
const uuid=s=>/^[a-f0-9-]{36}$/i.test(s||'');
export function validateDocuments(items=[],people=[],forms=[]){
 if(!Array.isArray(items)||items.length>20)throw Error('A case can contain up to 20 source documents.');
 const ids=new Set(),pids=new Set(people.map(p=>p.id)),fids=new Set(forms.map(f=>f.id));
 return items.map(d=>{
  if(!uuid(d.id)||ids.has(d.id))throw Error('Invalid document reference.');ids.add(d.id);
  if(typeof d.label!=='string'||!d.label.trim()||d.label.length>120||typeof d.name!=='string'||d.name.length>160||!documentTypes.includes(d.type))throw Error('Add a document label and type.');
  if(!Array.isArray(d.people)||!d.people.length||d.people.length>30||new Set(d.people).size!==d.people.length||d.people.some(id=>!pids.has(id)))throw Error('Link each document to at least one person in this case.');
  if(d.primaryPerson&&!d.people.includes(d.primaryPerson))throw Error('The document owner must be a linked person in this case.');
  if(!Array.isArray(d.forms)||d.forms.length>8||new Set(d.forms).size!==d.forms.length||d.forms.some(id=>!fids.has(id)))throw Error('Link documents only to forms in this case.');
  if(typeof d.data!=='string'||d.data.length>2800000||!/^[A-Za-z0-9+/]*={0,2}$/.test(d.data))throw Error('Invalid source document.');
  const raw=atob(d.data),b=Uint8Array.from(raw,c=>c.charCodeAt(0));
  if(!b.length||b.length>documentLimit)throw Error('Source documents must be 2 MB or smaller.');
  const head=new TextDecoder().decode(b.slice(0,12));
  const valid=d.mime==='application/pdf'?head.startsWith('%PDF-'):d.mime==='image/jpeg'?b[0]===255&&b[1]===216&&b[2]===255:d.mime==='image/png'?b.slice(0,8).join(',')==='137,80,78,71,13,10,26,10':d.mime==='image/webp'?head.startsWith('RIFF')&&head.slice(8,12)==='WEBP':d.mime==='text/plain'?!b.includes(0):false;
  if(!valid)throw Error('Use a valid JPG, PNG, WebP, PDF, or TXT document.');
  return {id:d.id,label:d.label.trim(),name:d.name,type:d.type,mime:d.mime,data:d.data,...(d.primaryPerson?{primaryPerson:d.primaryPerson}:{}),people:[...d.people],forms:[...d.forms]};
 });
}
export function applyDocumentDetails(doc,people,rows,allowedFields){
 const changes=[];
 for(const row of rows){
  if(!allowedFields.includes(row.key)||typeof row.value!=='string'||!row.value.trim()||row.value.length>180)throw Error('Review the field and value before applying.');
  const targets=row.person==='all'?doc.people:[row.person];
  if(!targets.length||targets.some(id=>!doc.people.includes(id)||!people.some(p=>p.id===id)))throw Error('Choose a person linked to this document.');
  for(const id of targets){const p=people.find(p=>p.id===id);if(p.values[row.key]&&p.values[row.key]!==row.value&&!row.replace)throw Error('Confirm replacement of existing details.');changes.push({id,key:row.key,value:row.value});}
 }
 if(!changes.length)throw Error('Select at least one detail to apply.');
 for(const c of changes){const p=people.find(p=>p.id===c.id);p.values[c.key]=c.value;p.reviewed=false;}
 return changes;
}
