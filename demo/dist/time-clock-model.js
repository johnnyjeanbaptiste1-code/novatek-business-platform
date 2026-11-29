// All timestamps passed to clockOperation come from the server, never form data.
const fail=m=>{throw Error(m)};
export function clockDay(at,zone='UTC'){
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(at));
 const value=type=>parts.find(p=>p.type===type).value;return `${value('year')}-${value('month')}-${value('day')}`;
}
export function clockSeconds(shift,now){
 const end=Date.parse(shift.endedAt||now),start=Date.parse(shift.startedAt);
 const duration=(a,b)=>Math.max(0,Math.floor((Date.parse(b)-Date.parse(a))/1000));
 const breaks=(shift.breaks||[]).reduce((n,b)=>n+duration(b.startedAt,b.endedAt||shift.endedAt||now),0);
 const unpaid=(shift.breaks||[]).filter(b=>b.kind==='Unpaid break').reduce((n,b)=>n+duration(b.startedAt,b.endedAt||shift.endedAt||now),0);
 return {elapsed:Math.max(0,Math.floor((end-start)/1000)),breaks,unpaid,net:Math.max(0,Math.floor((end-start)/1000)-unpaid)};
}
export function clockOperation(d,action,p,actor,branches,now){
 const e=d.employees.find(e=>e.id===p.employeeId&&e.status!=='Inactive');if(!e)fail('Choose an active employee.');
 const b=branches.find(b=>b.id===e.branchId&&!b.archived);if(!b||(actor.role!=='Owner'&&!(actor.branchIds||[]).includes(b.id)))fail('Branch access denied.');
 if(['Viewer','Accountant'].includes(actor.role))fail('Your role is read-only.');
 const onBehalf=e.userId!==actor.id;
 if(onBehalf&&!['Owner','Manager'].includes(actor.role))fail('You can submit only your own records.');
 const reasons=['Employee requested assistance','Shared workplace clock','Missed clock action'];
 if(onBehalf&&!reasons.includes(p.reason))fail('Choose a reason for recording time for another employee.');
 let zone=b.timeZone||'UTC';try{clockDay(now,zone)}catch{zone='UTC'}
 const date=clockDay(now,zone),active=d.shifts.find(s=>s.employeeId===e.id&&!s.endedAt);
 const stamp={at:now,actor:actor.id,reason:onBehalf?p.reason:'Self service',action};
 if(action==='clock.in'){
  if(active)fail('This employee is already clocked in.');
  if(d.time.some(r=>r.employeeId===e.id&&r.date===date&&!r.shiftId&&r.status!=='Rejected'))fail('Manual hours already exist for this date. Review them before clocking in.');
  const shift={id:crypto.randomUUID(),employeeId:e.id,employeeName:e.name,userId:e.userId,branchId:b.id,companyId:e.companyId,timeZone:zone,date,startedAt:now,endedAt:null,breaks:[],actions:[stamp]};d.shifts.push(shift);return shift;
 }
 if(!active)fail('Clock in before recording this action.');
 const last=active.actions.at(-1)?.at||active.startedAt;if(Date.parse(now)<Date.parse(last))fail('Clock timestamp cannot precede the previous action.');
 const rest=active.breaks.find(x=>!x.endedAt);
 if(action==='clock.break'){
  if(rest)fail('A break is already running.');if(!['Paid break','Unpaid break'].includes(p.kind))fail('Choose a break type.');active.breaks.push({kind:p.kind,startedAt:now,endedAt:null});
 }else if(action==='clock.resume'){
  if(!rest)fail('No break is running.');rest.endedAt=now;
 }else if(action==='clock.out'){
  if(rest)rest.endedAt=now;active.endedAt=now;const seconds=clockSeconds(active,now);active.netSeconds=seconds.net;
  d.time.push({id:crypto.randomUUID(),shiftId:active.id,employeeId:e.id,employeeName:e.name,userId:active.userId,branchId:active.branchId,companyId:active.companyId,date:active.date,hours:Math.round(seconds.net/3600*1000000)/1000000,status:'Pending',at:now});
 }else fail('Unsupported clock action.');
 active.actions.push(stamp);return active;
}
