const live=r=>r&&!r.deletedAt&&!r.launchExcluded;
export function clientRecords(workspace,clientId){
 const groups={};for(const kind of ['deals','quotes','onboardingPackages','projects','orders','invoices','tasks','messages'])groups[kind]=(workspace[kind]||[]).filter(live).filter(r=>r.contact===clientId||(kind==='messages'&&r.context?.recipient?.contactId===clientId));
 groups.industryRecords=(workspace.industryRecords||[]).filter(live).filter(r=>r.contact===clientId);const invoices=new Set(groups.invoices.map(r=>r.id));groups.payments=(workspace.payments||[]).filter(live).filter(r=>invoices.has(r.invoice));return groups;
}
export function workQueue(workspace,branchData,{includeWorkspace=true}={}){
 const rows=[],seen=new Set();const add=r=>{if(!seen.has(r.key)){seen.add(r.key);rows.push(r)}};
 if(includeWorkspace)for(const t of (workspace.tasks||[]).filter(live)){const c=(workspace.contacts||[]).find(c=>c.id===t.contact);add({key:'workspace:'+t.id,id:t.id,source:'Workspace task',title:t.name||'Untitled task',detail:t.detail||'',clientId:c?.id||'',client:c?.company||c?.name||'No linked client',owner:t.owner||t.assignee||'Unassigned',due:String(t.due||t.date||'').slice(0,10),status:t.done?'Done':t.status||'Open',companyId:'main',branchId:t.branchId||'',ref:t.id})}
 for(const t of (branchData?.coordination||[]).filter(live)){const b=branchData.branches.find(b=>b.id===t.branchId);if(!b)continue;add({key:'branch:'+t.id,id:t.id,source:'Branch handoff',title:t.name||'Untitled handoff',detail:t.detail||'',clientId:t.clientId||'',client:(branchData.clients||[]).find(c=>c.id===t.clientId)?.name||'Branch operations',owner:t.assignee||'Unassigned',due:t.due||'',status:t.status||'Open',companyId:b.companyId,branchId:b.id,ref:t.id})}
 return rows.sort((a,b)=>(a.status==='Done')-(b.status==='Done')||(a.due||'9999').localeCompare(b.due||'9999')||a.key.localeCompare(b.key));
}
export function filterWork(rows,{company='',branch='',status='Open',search=''}={}){const q=search.trim().toLowerCase();return rows.filter(r=>(!company||r.companyId===company)&&(!branch||(branch==='unassigned'?!r.branchId:r.branchId===branch))&&(status==='All'||status==='Done'?status==='All'||r.status==='Done':r.status!=='Done')&&(!q||[r.title,r.detail,r.client,r.owner,r.source,r.ref].join(' ').toLowerCase().includes(q)))}
