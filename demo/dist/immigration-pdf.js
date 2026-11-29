import {mappingValue} from './immigration-model.js';

// These primary-person fields were checked against these exact official PDF bytes.
// A new edition or an altered upload falls back to manual mapping.
const verifiedForms={
 '7fc733d4639995d6ad4798f1031464d044bd0da4233caa4ada886e79e762a88f':{role:'Petitioner',fields:{'Pt2Line4a_FamilyName':'family','Pt2Line4b_GivenName':'given','Pt2Line4c_MiddleName':'middle','Pt2Line8_DateofBirth':'dob','Pt2Line7_CountryofBirth':'birthCountry'}},
 '1d2b2ca97b28abcd2c7e0d336396218b50d582c66450baddfbfda4ee7e779d18':{role:'Beneficiary',fields:{'Pt1Line3a_FamilyName':'family','Pt1Line3b_GivenName':'given','Pt1Line3c_MiddleName':'middle'}},
 'ddf0b845399ef4ad252468f41820eddf8a726bb982d032bb6fc4a861f2c08130':{role:'Sponsor',fields:{'P4_Line1a_FamilyName':'family','P4_Line1b_GivenName':'given','P4_Line1c_MiddleName':'middle','P4_Line6_DateOfBirth':'dob'}}
};
export function suggestedMapping(field,role){return field.suggestion?.role===role?field.suggestion.key:''}

async function open(bytes,lib){const task=lib.getDocument({data:bytes.slice(),isEvalSupported:false,standardFontDataUrl:new URL('./vendor/pdf-forms/standard_fonts/',import.meta.url).href,enableXfa:false,password:''});try{const pdf=await task.promise;const meta=await pdf.getMetadata();if(pdf.isPureXfa||(meta.info.IsXFAPresent&&!meta.info.IsAcroFormPresent))throw Error('XFA forms require a compatible PDF editor. The original has not been changed.');const raw=await pdf.getFieldObjects(),fields=Object.fromEntries(Object.entries(raw instanceof Map?Object.fromEntries(raw):raw||{}).map(([name,items])=>[name,items.filter(x=>x.type)]));if(Object.values(fields||{}).flat().some(x=>x.type==='signature'))throw Error('Signature-enabled PDFs require separate review in a compatible PDF editor.');return {task,pdf,fields}}catch(e){await task.destroy();throw e}}
export async function inspectPDFJS(bytes,lib){
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(x=>x.toString(16).padStart(2,'0')).join(''),known=verifiedForms[digest];
 const {task,pdf,fields}=await open(bytes,lib);
 try{
  const labels=new Map();for(let page=1;page<=pdf.numPages;page++){for(const a of await (await pdf.getPage(page)).getAnnotations()){if(a.fieldName&&!labels.has(a.fieldName))labels.set(a.fieldName,{label:a.alternativeText||a.fieldName,page})}}
  const result=Object.entries(fields||{}).filter(([,xs])=>xs.some(x=>x.type==='text'&&x.editable!==false)).map(([name,xs])=>{
   const leaf=name.split('.').at(-1).replace(/\[\d+\]$/,''),key=known?.fields[leaf];
   return {name,existing:xs[0].value||'',max:xs[0].charLimit||0,...labels.get(name),suggestion:key?{role:known.role,key}:null};
  });
  if(!result.length)throw Error('No editable text fields found. Use a fillable PDF; scanned forms cannot be batch-filled.');return result;
 }finally{await task.destroy()}
}
export async function fillPDFJS(item,people,lib){if(!item.reviewed||!item.editionChecked)throw Error('Review each form edition and mapping before generating drafts.');const {task,pdf,fields}=await open(item.bytes,lib);try{let count=0;for(const [name,map]of Object.entries(item.mapping)){if(!map)continue;if(/signature|signhere|date.?signed/i.test(name))throw Error('Signatures must be completed separately.');const person=people.find(p=>p.id===map.split(':')[0]);if(!person?.reviewed)throw Error('Review applicant information first.');const value=mappingValue(map,people);if(!value)throw Error('A mapped profile field is blank. Complete it or remove the mapping.');const fs=fields[name];if(!fs?.length||fs.some(f=>f.type!=='text'||f.editable===false||(f.charLimit>0&&value.length>f.charLimit)))throw Error('A field is read-only or too short. Review the mapping.');for(const f of fs)pdf.annotationStorage.setValue(f.id,{value});count++}if(!count)throw Error('Map at least one field.');const bytes=await pdf.saveDocument();const verify=await open(bytes,lib);try{for(const [name,map]of Object.entries(item.mapping)){if(map&&!verify.fields[name]?.every(f=>f.value===mappingValue(map,people)))throw Error('The saved PDF did not preserve a value. Review this form in a compatible editor.')}}finally{await verify.task.destroy()}return {bytes,count}}finally{await task.destroy()}}
