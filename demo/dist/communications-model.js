import {reviewEmailAudience} from './email-audience.js';
export {reviewEmailAudience} from './email-audience.js';
// Internal communications share the People store and its authenticated branch scope.
const fail=m=>{throw Error(m)};
const active=e=>e.status!=='Inactive'&&e.userId;
const scope=(a,b)=>a.role==='Owner'||(a.branchIds||[]).includes(b);
export function canReadCommunication(r,a,employees){return a.role==='Owner'||(r.author===a.id&&r.branchIds.every(b=>scope(a,b)))||r.recipients.some(id=>employees.some(e=>active(e)&&e.userId===a.id&&e.id===id&&scope(a,e.branchId)&&r.branchIds.includes(e.branchId)))}
export function visibleCommunications(data,a){return (data.communications||[]).filter(r=>canReadCommunication(r,a,data.employees)).map(r=>a.role==='Owner'||r.author===a.id?r:{...r,recipients:r.recipients.filter(id=>data.employees.some(e=>e.id===id&&e.userId===a.id)),acknowledged:r.acknowledged.filter(id=>id===a.id)})}
export function communicationOperation(d,action,p,a,branches,now){
 d.communications??=[];
 if(action==='communication.publish'){
  if(!['Owner','Manager','Staff'].includes(a.role))fail('Your role cannot publish messages.');
  const subject=String(p.subject||'').trim(),body=String(p.body||'').trim();if(!subject||!body||subject.length>180||body.length>5000)fail('Enter a subject and message within the limits.');
  let recipients;
  const available=d.employees.filter(e=>active(e)&&scope(a,e.branchId)&&branches.some(b=>b.id===e.branchId&&!b.archived));
  if(a.role==='Staff'){
   if(p.audience!=='manager')fail('Employees can message their reporting manager.');
   const self=available.find(e=>e.userId===a.id),manager=available.find(e=>e.id===self?.managerId);
   if(!manager)fail('A linked reporting manager in your accessible branch is required.');recipients=[manager];
  }else{
   if(!['all','branch','department'].includes(p.audience))fail('Choose an audience.');
   if(p.audience==='branch'&&!branches.some(b=>b.id===p.branchId&&!b.archived&&scope(a,b.id)))fail('Branch access denied.');
   if(p.audience==='department'&&!String(p.department||'').trim())fail('Choose a department.');
   recipients=available.filter(e=>p.audience==='all'||p.audience==='branch'&&e.branchId===p.branchId||p.audience==='department'&&e.department===p.department);
  }
  if(!recipients.length)fail('No linked active employees match this audience.');
  if(d.communications.length>=500)fail('The communication archive is full. Export and review it before adding messages.');
  const r={id:crypto.randomUUID(),author:a.id,authorName:d.employees.find(e=>e.userId===a.id)?.name||a.role,subject,body,language:['en','fr','ht','es'].includes(p.language)?p.language:'en',recipients:[...new Set(recipients.map(e=>e.id))],branchIds:[...new Set(recipients.map(e=>e.branchId))],acknowledged:[],replies:[],at:now};d.communications.push(r);return r;
 }
 const r=d.communications.find(x=>x.id===p.id);if(!r||!canReadCommunication(r,a,d.employees))fail('Message access denied.');
 if(action==='communication.acknowledge'){
  if(!r.recipients.some(id=>d.employees.some(e=>active(e)&&e.id===id&&e.userId===a.id&&scope(a,e.branchId))))fail('Only recipients can acknowledge this message.');
  if(!r.acknowledged.includes(a.id))r.acknowledged.push(a.id);
 }else if(action==='communication.reply'){
  if(!['Owner','Manager','Staff'].includes(a.role))fail('Your role cannot publish messages.');
  const body=String(p.body||'').trim();if(!body||body.length>2000)fail('Enter a reply of at most 2000 characters.');if(r.replies.length>=100)fail('This conversation has reached its reply limit.');r.replies.push({author:a.id,authorName:d.employees.find(e=>e.userId===a.id)?.name||a.role,body,at:now});
 }else fail('Unsupported communication operation.');return r;
}
export function campaignRecipients(contacts,channel){
 if(channel==='Email')return reviewEmailAudience(contacts).recipients;const seen=new Set();return contacts.filter(c=>!c.deletedAt&&!c.launchExcluded&&!c.optOut&&!c.unsubscribed&&!c.doNotContact&&!c.marketingOptOut).flatMap(c=>{const recipient=String(channel==='Email'?c.email||'':c.phone||'').trim(),key=channel==='Email'?recipient.toLowerCase():recipient.replace(/[^\d+]/g,'');if(!key||seen.has(key)||channel==='Email'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(key))return [];seen.add(key);return [{contact:c.id,name:c.name,recipient}]})}

// The preview and server use the same active-employee and branch rules.
export function internalRecipients(context,p){
 if(!context)return [];
 const {data,actor,branches}=context;
 const available=data.employees.filter(e=>active(e)&&!e.deletedAt&&scope(actor,e.branchId)&&branches.some(b=>b.id===e.branchId&&!b.archived));
 if(actor.role==='Staff'){
  if(p.audience!=='manager')return [];
  const self=available.find(e=>e.userId===actor.id);
  return available.filter(e=>e.id===self?.managerId);
 }
 if(!['Owner','Manager'].includes(actor.role))return [];
 return available.filter(e=>p.audience==='all'||p.audience==='branch'&&e.branchId===p.branchId||p.audience==='department'&&e.department===p.department);
}
