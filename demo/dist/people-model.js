export {seedClockDemo} from './people-clock-demo.js';
import {clockOperation,clockDay} from './time-clock-model.js';
import {communicationOperation,visibleCommunications} from './communications-model.js';
export {clockSeconds,clockDay} from './time-clock-model.js';
const fail=m=>{throw Error(m)},text=(v,n=180)=>String(v??'').trim().slice(0,n);
export const empty=()=>({communications:[],shifts:[],employees:[],hierarchy:[],leave:[],time:[],tasks:[],events:[]});
export const manage=a=>['Owner','Manager'].includes(a.role);
export const access=(a,id)=>a.role==='Owner'||(a.branchIds||[]).includes(id);
const day=v=>{const s=text(v,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||new Date(s+'T12:00:00Z').toISOString().slice(0,10)!==s)fail('Choose a valid date.');return s};
export function visible(data,actor){const d=structuredClone(data),scope=r=>access(actor,r.branchId),self=r=>r.userId===actor.id;
 d.communications=visibleCommunications(data,actor);
 d.employees=d.employees.filter(r=>scope(r)&&(manage(actor)||actor.role==='Accountant'||self(r)));
 const ids=new Set(d.employees.map(e=>e.id));d.employees=d.employees.map(e=>({...e,managerId:ids.has(e.managerId)?e.managerId:''}));
 d.hierarchy=d.hierarchy.filter(r=>scope(r)).map(r=>({...r,parentId:access(actor,r.parentId)?r.parentId:''}));
 d.leave=d.leave.filter(r=>scope(r)&&(manage(actor)||self(r)));d.time=d.time.filter(r=>scope(r)&&(manage(actor)||self(r)||actor.role==='Accountant'&&r.status==='Approved'));
 d.shifts=(d.shifts||[]).filter(r=>scope(r)&&(manage(actor)||self(r)||actor.role==='Accountant'&&d.time.some(t=>t.shiftId===r.id&&t.status==='Approved')));
 d.tasks=d.tasks.filter(r=>scope(r)&&(manage(actor)||self(r)));d.events=d.events.filter(r=>scope(r)&&(manage(actor)||r.actor===actor.id)).map(({fingerprint,...r})=>r);return d;
}
export function apply(source,action,p,actor,branches,members,requestId,now=new Date().toISOString()){
 if(!actor?.id||!['Owner','Manager','Staff','Accountant','Viewer'].includes(actor.role))fail('People access denied.');
 if(!/^[a-zA-Z0-9_-]{8,100}$/.test(requestId||''))fail('A unique operation ID is required.');
 const fingerprint=JSON.stringify({action,p,actor:actor.id}),prior=source.events.find(e=>e.requestId===requestId);if(prior){if(prior.fingerprint!==fingerprint)fail('Operation ID already used.');return {data:source,target:prior.target,replayed:true}}
 const d=structuredClone(source);d.shifts??=[];let target='',branchId='';
 const owner=()=>{if(actor.role!=='Owner')fail('Only the business owner can change the organization or employee profile.')};
 const branch=id=>{const b=branches.find(b=>b.id===id&&!b.archived);if(!b||!access(actor,id))fail('Branch access denied.');branchId=id;return b};
 const employee=id=>{const e=d.employees.find(e=>e.id===id&&e.status!=='Inactive');if(!e)fail('Choose an active employee.');branch(e.branchId);return e};
 const work=e=>{if(!manage(actor)&&e.userId!==actor.id)fail('You can submit only your own records.');if(['Viewer','Accountant'].includes(actor.role))fail('Your role is read-only.')};
 const review=row=>{branch(row.branchId);if(!manage(actor))fail('A manager must review this record.');if(row.userId===actor.id)fail('Another manager must review your own request.');if(row.status!=='Pending')fail('This record has already been reviewed.')};
 const add=(key,row)=>{const r={id:crypto.randomUUID(),...row,at:now};d[key].push(r);target=r.id;return r};
 if(action.startsWith('communication.')){const message=communicationOperation(d,action,p,actor,branches,now);target=message.id;branchId=message.branchIds[0]||'';}else if(action.startsWith('clock.')){const shift=clockOperation(d,action,p,actor,branches,now);target=shift.id;branchId=shift.branchId;}else if(action==='employee.save'){
  owner();const b=branch(p.branchId),old=p.id?d.employees.find(e=>e.id===p.id):null;if(p.id&&!old)fail('Employee not found.');const name=text(p.name),code=text(p.code,40);if(!name||!code)fail('Employee name and code are required.');if(d.employees.some(e=>e.id!==p.id&&e.code.toLowerCase()===code.toLowerCase()))fail('Employee code already exists.');
  const email=text(p.email);if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))fail('Enter a valid work email.');const userId=text(p.userId);if(userId&&!members.some(m=>m.id===userId)&&userId!==actor.id)fail('Link an accepted teammate only.');if(userId&&d.employees.some(e=>e.id!==p.id&&e.userId===userId&&e.status!=='Inactive'))fail('This teammate is already linked to an active employee.');
  const manager=d.employees.find(e=>e.id===p.managerId);if(p.managerId&&(!manager||manager.companyId!==b.companyId||manager.status==='Inactive'))fail('Choose an active manager in the same business.');let next=manager,seen=new Set();while(next){if(next.id===p.id||seen.has(next.id))fail('Reporting lines cannot form a cycle.');seen.add(next.id);next=d.employees.find(e=>e.id===next.managerId)}
  const row={name,code,email,phone:text(p.phone,50),title:text(p.title),department:text(p.department),branchId:b.id,companyId:b.companyId,managerId:manager?.id||'',userId,startDate:day(p.startDate),type:['Full-time','Part-time','Contractor','Temporary'].includes(p.type)?p.type:'Full-time',status:['Active','Onboarding','Inactive'].includes(p.status)?p.status:'Active'};
  if(old){if(d.shifts.some(s=>s.employeeId===old.id&&!s.endedAt)&&(old.branchId!==row.branchId||old.userId!==row.userId||row.status==='Inactive'))fail('Clock out before transferring, unlinking or deactivating this employee.');if(old.companyId!==b.companyId)fail('Employee business entity cannot change.');if(row.status==='Inactive'&&d.employees.some(e=>e.managerId===old.id&&e.status!=='Inactive'))fail('Reassign direct reports before deactivating this manager.');if(old.branchId!==b.id&&(d.leave.some(r=>r.employeeId===old.id&&r.status==='Pending')||d.time.some(r=>r.employeeId===old.id&&r.status==='Pending')||d.tasks.some(r=>r.employeeId===old.id&&r.status!=='Done')))fail('Resolve pending requests, hours and onboarding tasks before moving this employee.');Object.assign(old,row);target=old.id}else add('employees',row);
 }else if(action==='hierarchy.save'){
  owner();const b=branch(p.branchId),parent=p.parentId?branches.find(x=>x.id===p.parentId&&!x.archived&&x.companyId===b.companyId):null;if(p.parentId&&!parent)fail('Choose a parent branch in the same business.');let next=parent?.id,seen=new Set([b.id]);while(next){if(seen.has(next))fail('Branch hierarchy cannot form a cycle.');seen.add(next);next=d.hierarchy.find(h=>h.branchId===next)?.parentId}
  d.hierarchy=d.hierarchy.filter(h=>h.branchId!==b.id);d.hierarchy.push({branchId:b.id,parentId:parent?.id||''});target=b.id;
 }else if(action==='leave.request'){
  const e=employee(p.employeeId);work(e);const start=day(p.start),end=day(p.end);if(end<start)fail('End date must be on or after start date.');if(d.leave.some(r=>r.employeeId===e.id&&!['Rejected','Cancelled'].includes(r.status)&&r.start<=end&&r.end>=start))fail('A leave request already covers these dates.');if(!['Vacation','Personal','Unpaid','Other'].includes(p.kind))fail('Choose a leave category.');add('leave',{employeeId:e.id,employeeName:e.name,userId:e.userId,branchId:e.branchId,companyId:e.companyId,start,end,kind:p.kind,status:'Pending'});
 }else if(action==='leave.review'||action==='time.review'){
  const key=action.startsWith('leave')?'leave':'time',row=d[key].find(r=>r.id===p.id);if(!row)fail('Record not found.');review(row);if(!['Approved','Rejected'].includes(p.status))fail('Choose an approval decision.');Object.assign(row,{status:p.status,reviewedBy:actor.id,reviewedAt:now});target=row.id;
 }else if(action==='leave.cancel'){
  const row=d.leave.find(r=>r.id===p.id);if(!row)fail('Record not found.');branch(row.branchId);if(['Viewer','Accountant'].includes(actor.role))fail('Your role is read-only.');if(!manage(actor)&&row.userId!==actor.id)fail('Access denied.');if(!['Pending','Approved'].includes(row.status))fail('This request is already closed.');row.status='Cancelled';target=row.id;
 }else if(action==='time.submit'){
  const e=employee(p.employeeId);work(e);const date=day(p.date),hours=Number(p.hours);if(d.shifts.some(s=>s.employeeId===e.id&&!s.endedAt))fail('Clock out before submitting manual hours.');if(date>now.slice(0,10))fail('Attendance cannot be recorded for a future date.');if(!Number.isFinite(hours)||hours<=0||hours>24||Math.abs(Math.round(hours*100)-hours*100)>0.000001)fail('Enter hours between 0 and 24 with at most two decimals.');if(d.time.some(r=>r.employeeId===e.id&&r.date===date&&r.status!=='Rejected'))fail('Hours are already recorded for this date.');add('time',{employeeId:e.id,employeeName:e.name,userId:e.userId,branchId:e.branchId,companyId:e.companyId,date,hours,status:'Pending'});
 }else if(action==='task.add'){
  if(!manage(actor))fail('A manager must assign onboarding tasks.');const e=employee(p.employeeId),name=text(p.name);if(!name)fail('Choose a task.');add('tasks',{employeeId:e.id,employeeName:e.name,userId:e.userId,branchId:e.branchId,companyId:e.companyId,name,due:day(p.due),status:'Open'});
 }else if(action==='task.complete'){
  const row=d.tasks.find(r=>r.id===p.id);if(!row)fail('Task not found.');branch(row.branchId);work(row);if(row.status==='Done')fail('Task already completed.');row.status='Done';row.completedAt=now;target=row.id;
 }else fail('Unsupported People operation.');
 d.events.push({id:crypto.randomUUID(),requestId,fingerprint,action,target,branchId,actor:actor.id,at:now});return {data:d,target};
}
export function approvedHours(data,{branchIds,start,end}){day(start);day(end);if(end<start)fail('Invalid reporting period.');return data.time.filter(r=>branchIds.includes(r.branchId)&&r.status==='Approved'&&r.date>=start&&r.date<=end)}
export function demo(branches,members,now=new Date()){
 const d=empty(),date=n=>new Date(now.getTime()+n*86400000).toISOString().slice(0,10);d.employees=members.map((m,i)=>({id:'people-demo-'+i,userId:m.id,code:'EMP-'+(1001+i),name:m.name,email:m.email,phone:'+1 202 555 '+String(110+i).padStart(4,'0'),title:['Branch manager','Client service specialist','Operations coordinator'][i%3],department:['Management','Client services','Operations'][i%3],branchId:branches[Math.floor(i/3)%branches.length].id,companyId:branches[Math.floor(i/3)%branches.length].companyId,managerId:i%3?'people-demo-'+(i-i%3):'',type:i%5?'Full-time':'Part-time',startDate:date(-120-i*8),status:i%6===5?'Onboarding':'Active'}));
 d.hierarchy=branches.map((b,i)=>({branchId:b.id,parentId:i?branches[i===5?4:0].id:''}));
 d.employees.forEach((e,i)=>{for(let j=1;j<=5;j++)d.time.push({id:'time-demo-'+i+'-'+j,employeeId:e.id,employeeName:e.name,userId:e.userId,branchId:e.branchId,companyId:e.companyId,date:date(-j),hours:i%5===0?6:8,status:j===1?'Pending':'Approved',reviewedBy:j===1?'':'fictional-owner',reviewedAt:j===1?'':date(0)});d.tasks.push({id:'task-demo-'+i,employeeId:e.id,employeeName:e.name,userId:e.userId,branchId:e.branchId,companyId:e.companyId,name:['Welcome orientation','Review role and responsibilities','Confirm workplace access'][i%3],due:date(i%5-2),status:i%3?'Open':'Done'});if(i%3===1)d.leave.push({id:'leave-demo-'+i,employeeId:e.id,employeeName:e.name,userId:e.userId,branchId:e.branchId,companyId:e.companyId,start:date(i+2),end:date(i+3),kind:'Vacation',status:i%2?'Pending':'Approved'})});return d;
}
