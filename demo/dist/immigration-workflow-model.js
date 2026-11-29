export function readiness(session){
 const items=[];
 if(!session.people?.length||session.people.some(p=>!p.reviewed))items.push({step:0,message:'Review the details for every person.'});
 if(!session.forms?.length)items.push({step:2,message:'Add at least one fillable application.'});
 for(const f of session.forms||[]){
  if(f.error){items.push({step:3,message:'Remove or replace unsupported forms.'});continue;}
  if(!f.editionChecked||!f.reviewed)items.push({step:3,message:'Confirm the edition and field matches for each form.'});
  const mappings=Object.values(f.mapping||{}).filter(Boolean);
  if(!mappings.length)items.push({step:3,message:'Match at least one detail in each form.'});
  if(mappings.some(m=>{const[id,key]=m.split(':');return !session.people.find(p=>p.id===id)?.values[key]}))items.push({step:3,message:'Complete missing details or remove their field matches.'});
 }
 return items.filter((x,i,a)=>a.findIndex(y=>y.message===x.message)===i);
}
