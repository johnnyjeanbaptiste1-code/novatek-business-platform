function reviewActionChoices(task,clientId){
 const choices=[];
 for(const kind of ['invoices','quotes','projects','deals','orders','onboardingPackages'])for(const record of state[kind]||[]){
  if(record.deletedAt||!clientId||record.contact!==clientId)continue;
  choices.push([kind+':'+record.id,t({invoices:'Invoice',quotes:'Quote',projects:'Project',deals:'Opportunity',orders:'Order',onboardingPackages:'Client onboarding'}[kind])+' · '+(record.name||record.id)]);
 }
 const text=String((task?.name||'')+' '+(task?.detail||''));
 const matches=choices.filter(([value])=>text.includes(value.slice(value.indexOf(':')+1)));
 const base=clientId?[['journey',t('Customer journey')],['documents',t('Client documents')],['appointment',t('New appointment')]]:[['appointments',t('Appointments & tasks')],['projects',t('Projects')]];
 return [...matches,...base,...choices.filter(([v])=>!matches.some(([m])=>m===v))];
}
function enhanceReviewActions(title){
 const form=document.querySelector('#modal-form'),footer=form?.querySelector('.modal-foot');
 if(!footer||!['Review next step','Review workspace task'].includes(title))return;
 if(title==='Review workspace task'){
  const group=document.createElement('div');group.id='review-action-context';footer.before(group);updateWorkspaceActionChoices();
  const note=document.createElement('p');note.className='muted';note.textContent=t('Take action saves this task and opens the selected workspace. It does not send a message or collect payment.');group.after(note);
  const message=document.createElement('button');message.type='button';message.textContent=t('Review message');message.onclick=()=>{const f=new FormData(form),id=f.get('contact');if(!state.contacts.some(c=>c.id===id&&!c.deletedAt)){toast(t('Choose a valid linked client before following up.'));return}if(!form.reportValidity())return;saveReviewedWorkspaceTask(f);communication(id,'Meeting follow-up',{summary:String(f.get('name')||'')+'\n'+String(f.get('detail')||''),source:'Workspace task'});};footer.append(message);
 }
 const action=document.createElement('button');action.type='button';action.className='primary';action.textContent=t('Take action');action.dataset.reviewTakeAction=title;action.onclick=()=>takeReviewAction(title);footer.append(action);
}
function updateWorkspaceActionChoices(){const form=document.querySelector('#modal-form'),group=document.getElementById('review-action-context');if(!group)return;const task=state.tasks.find(r=>r.id===form.elements.reviewTaskId?.value);group.innerHTML=selectField('Next action','reviewDestination',reviewActionChoices(task,form.elements.contact.value));}
function saveReviewedWorkspaceTask(f){const task=state.tasks.find(r=>r.id===f.get('reviewTaskId')&&!r.deletedAt);if(!task)throw Error('Task no longer available.');Object.assign(task,{name:String(f.get('name')||'').trim(),detail:f.get('detail'),contact:f.get('contact'),owner:f.get('owner'),due:f.get('due'),done:f.get('done')==='true'});save();return task;}
function openReviewDestination(destination,clientId,{date='',name=''}={}){
 const client=state.contacts.find(c=>c.id===clientId&&!c.deletedAt);
 const separator=destination.indexOf(':');if(separator>0){const kind=destination.slice(0,separator),id=destination.slice(separator+1);if(!['invoices','quotes','projects','deals','orders','onboardingPackages'].includes(kind)||!(state[kind]||[]).some(r=>r.id===id&&r.contact===clientId&&!r.deletedAt))throw Error('Linked record no longer available.');flowOpenRecord(kind,id);return;}
 if(destination==='appointments'||destination==='projects'){close();navigate(destination==='projects'?'Projects':'Appointments');return;}
 if(!client)throw Error('Choose a valid linked client before following up.');
 if(destination==='documents'){uxContactDetail(client.id,'documents');return;}
 if(destination==='journey'){journeyClient=client.id;close();navigate('Customer journey');return;}
 if(destination==='appointment'){simpleForm('appointment');const form=document.querySelector('#modal-form');for(const [key,value] of Object.entries({contact:client.id,workflowName:client.name||'',workflowEmail:client.email||'',workflowPhone:client.phone||''}))form.elements.namedItem(key).value=value;if(date)form.elements.date.value=date;if(name)form.elements.namedItem('name').value=name;return;}
 throw Error('Choose an action to continue.');
}
function takeReviewAction(title){
 try{const form=document.querySelector('#modal-form'),f=new FormData(form);if(title==='Review workspace task'){
  if(!form.reportValidity())return;const options=reviewActionChoices(state.tasks.find(r=>r.id===f.get('reviewTaskId')),f.get('contact')),destination=f.get('reviewDestination');if(!options.some(([v])=>v===destination))throw Error('Choose an action to continue.');const task=saveReviewedWorkspaceTask(f);openReviewDestination(destination,task.contact,{name:task.name});return;
 }
 const clientId=f.get('nextClient'),kind=f.get('nextTask');
 if(kind==='payment'){const invoice=state.invoices.find(r=>r.id===f.get('nextInvoice')&&r.contact===clientId&&!r.deletedAt&&!['Paid','Void','Cancelled'].includes(r.status));if(!invoice)throw Error('Select an open invoice belonging to this client.');openReviewDestination('invoices:'+invoice.id,clientId);}
 else openReviewDestination(kind==='documents'?'documents':'appointment',clientId,{date:String(f.get('nextAppointment')||'')});
 }catch(error){toast(t(error.message));}
}
document.addEventListener('change',e=>{if(e.target.name==='contact'&&document.getElementById('review-action-context'))updateWorkspaceActionChoices();});
