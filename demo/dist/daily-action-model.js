// No provider calls or record writes. All amounts come from the caller's shared financial rules.
export function actionBrief(items=[],stock=[]){
 const unique=[...new Map(items.map(x=>[x.key,x])).values()];
 return {priorities:unique.slice(0,3),overdue:unique.filter(x=>x.type==='payment'&&x.priority===0),documents:unique.filter(x=>x.type==='documents'),stock:stock.filter(x=>x.available<=x.threshold),total:unique.length};
}
export function setupProgress(ws={}){
 const alive=x=>x&&!x.deletedAt&&!x.launchExcluded;
 const profile=ws.businessProfile||{};
 return [
 {key:'profile',label:'Review business details',done:!!(ws.business&&ws.industry&&(profile.email||profile.companyEmail||profile.phone||profile.businessPhone))},
 {key:'contacts',label:'Add or import customers',done:(ws.contacts||[]).some(alive)},
 {key:'catalog',label:'Choose your products or services',done:(ws.products||[]).some(alive)},
 {key:'invoice',label:'Prepare your first invoice',done:(ws.invoices||[]).some(x=>alive(x)&&!['Void','Cancelled'].includes(x.status))}
 ];
}
export function deliveryEvidence(messages=[]){
 const active=messages.filter(x=>!x.deletedAt);
 return {draft:active.filter(x=>x.status==='Draft').length,queued:active.filter(x=>['Queued','Scheduled','Pending'].includes(x.status)).length,delivered:active.filter(x=>x.status==='Delivered').length,failed:active.filter(x=>['Failed','Undelivered','Bounced'].includes(x.status)).length};
}
export function portalNext(portal={}){
 const docs=portal.documents||[],requests=portal.requests||[],packages=portal.packages||[];
 const actions=[];
 docs.forEach((d,i)=>{if(d.kind==='quotes'&&!d.acceptedAt&&!['Void','Cancelled','Rejected','Declined'].includes(d.status))actions.push({kind:'quote',index:i,label:'Review quote'});});
 packages.forEach((p,i)=>{if(!['Signed','Revoked','Cancelled','Expired'].includes(p.status))actions.push({kind:'package',index:i,label:'Review agreement'});});
 requests.forEach((r,i)=>{if(['Requested','Customer notified'].includes(r.status)&&!(portal.files||[]).some(f=>f.request===r.id))actions.push({kind:'request',index:i,label:'Provide requested document'});});
 docs.forEach((d,i)=>{if(d.kind==='invoices'&&Number(d.remaining)>0&&!['Void','Cancelled','Draft'].includes(d.status))actions.push({kind:'invoice',index:i,label:'Review payment options'});});
 return actions;
}
