import {clockDay,clockSeconds} from './time-clock-model.js';
// Called only by the explicitly fictional, browser-local demonstration workspace.
// Existing punches and approval decisions are retained; repeat loads are idempotent.
export function seedClockDemo(source,branches,now=new Date()){
 const d=structuredClone(source);d.shifts??=[];d.clockDemoEmployees??=[];
 const stamp=now.getTime(),iso=ms=>new Date(ms).toISOString(),actor='fictional-owner';
 const action=(name,at)=>({action:name,at,actor,reason:'Fictional example'});
 d.employees.filter(e=>e.id.startsWith('people-demo-')).forEach((e,index)=>{
  if(d.clockDemoEmployees.includes(e.id))return;
  const branch=branches.find(b=>b.id===e.branchId);if(!branch)return;
  const zone=branch.timeZone||'UTC',base={employeeId:e.id,employeeName:e.name,userId:e.userId,branchId:e.branchId,companyId:e.companyId,timeZone:zone,fictional:true};
  const rows=d.time.filter(r=>r.employeeId===e.id&&r.id.startsWith('time-demo-')&&!r.shiftId);
  for(const row of rows){
   const id='clock-'+row.id;if(d.shifts.some(s=>s.id===id))continue;
   const start=Date.parse(row.date+'T13:00:00Z'),net=Math.round(Number(row.hours)*3600);
   if(!Number.isFinite(start)||!Number.isFinite(net)||net<=0)continue;
   const lunch=Math.min(3*3600,Math.floor(net/2)),rest=Math.min(15*60,Math.floor(net/4));
   const shift={...base,id,date:row.date,startedAt:iso(start),endedAt:iso(start+(net+1800)*1000),breaks:[{kind:'Paid break',startedAt:iso(start+rest*1000),endedAt:iso(start+rest*2*1000)},{kind:'Unpaid break',startedAt:iso(start+lunch*1000),endedAt:iso(start+(lunch+1800)*1000)}]};
   shift.actions=[action('clock.in',shift.startedAt),...shift.breaks.flatMap(b=>[action('clock.break',b.startedAt),action('clock.resume',b.endedAt)]),action('clock.out',shift.endedAt)].sort((a,b)=>a.at.localeCompare(b.at));
   shift.netSeconds=clockSeconds(shift,shift.endedAt).net;
   d.shifts.push(shift);row.shiftId=id;
  }
  const today=clockDay(iso(stamp),zone),hasCurrent=d.shifts.some(s=>s.employeeId===e.id&&(!s.endedAt||s.date===today)),hasManual=d.time.some(r=>r.employeeId===e.id&&r.date===today&&r.status!=='Rejected'&&!r.shiftId);
  if(e.status!=='Inactive'&&index%3!==2&&!hasCurrent&&!hasManual){
   const start=stamp-(index%3===0?2.5:3)*3600000,shift={...base,id:'clock-demo-active-'+e.id,date:clockDay(iso(start),zone),startedAt:iso(start),endedAt:null,breaks:[],actions:[action('clock.in',iso(start))]};
   if(index%3===1){const at=iso(stamp-15*60000);shift.breaks.push({kind:'Unpaid break',startedAt:at,endedAt:null});shift.actions.push(action('clock.break',at))}
   d.shifts.push(shift);
  }
  d.clockDemoEmployees.push(e.id);
 });
 d.shifts.sort((a,b)=>a.startedAt.localeCompare(b.startedAt));return d;
}
