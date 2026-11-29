// Administrative workflow only. No legal conclusions or eligibility assessment.
export function serviceRows(records, checklists, documents, today) {
 return records.filter(r=>r.industry==='Immigration services'&&!r.deletedAt).map(r=>{
  const missing=documents.filter((_,i)=>!checklists[r.id+':'+i]);
  const completed=r.status==='Complete';
  return {record:r,missing,completed,followUpDue:!completed&&!!r.followUp&&r.followUp<=today,
   overdue:!completed&&!!r.due&&r.due<today,
   nextAction:r.nextAction||(completed?'Service completed':missing.length?'Request missing checklist items':'Review client-provided information')};
 });
}
export function administrativeSummary(row) {
 const r=row.record;
 return ['Client: '+(r.client||'Not linked'),'Service: '+r.name,'Administrative stage: '+r.status,
  'Assigned staff: '+(r.owner||'Unassigned'),'Internal target date: '+(r.due||'Not set'),
  'Next action: '+row.nextAction,'Follow-up date: '+(r.followUp||'Not set'),
  'Unchecked checklist items: '+(row.missing.join(', ')||'None'),
  'Checklist completion records staff tracking; it does not verify document validity, eligibility, or government acceptance.'].join('\n');
}
