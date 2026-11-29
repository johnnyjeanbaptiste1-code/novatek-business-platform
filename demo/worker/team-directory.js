// Read the actual grants; never create a second editable role store.
export function effectiveAccess(member,branches={},vendors={}) {
 const grant=(branches.grants||[]).find(g=>g.member===member);
 if(grant){const locations=(branches.branches||[]).filter(b=>!b.archived&&(grant.branchIds||[]).includes(b.id));
 return {role:grant.role,scope:grant.role==='Revoked'?'No branch access':locations.length?locations.map(b=>b.name).join(', '):'No active branches',branches:locations.map(b=>({id:b.id,name:b.name,companyId:b.companyId})),crossStock:!!grant.crossStock,vendorRole:null};}
 return {role:'Viewer',scope:'Shared summaries',branches:[],crossStock:false,vendorRole:vendors.role||null};
}
