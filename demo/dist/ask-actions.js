const askWelcome='Good morning! I can summarize your pipeline, flag overdue invoices, prepare a meeting brief, or check stock. What would you like to review?';
let guardianReplyIndex=-1;
function askCreateReply(question,text){return {role:'assistant',text,question,actionIntent:AskActions.intent(question,text,guardianIntent(question)||''),invoiceIds:AskActions.invoiceIds(text,state.invoices||[])};}
function askResponseHTML(reply,index){return `<div class="chat-bubble assistant"><div class="ask-response-text" data-user-content>${esc(reply.text)}</div><div class="ask-response-actions"><button type="button" class="primary small" data-ask-action="${index}">${esc(t('Take action'))} →</button></div>${(reply.notes||[]).map(n=>`<div class="ask-response-note"><strong>${esc(t('Internal note'))}</strong><p data-user-content>${esc(n.text)}</p></div>`).join('')}</div>`;}
function askChatHTML(){return state.chat.length?state.chat.map((c,i)=>c.role==='assistant'?askResponseHTML(c,i):`<div class="chat-bubble user" data-user-content>${esc(c.text)}</div>`).join(''):askResponseHTML({text:t(askWelcome)},-1);}
function askGuardianHTML(){const reply=state.chat[guardianReplyIndex];return reply?.role==='assistant'?askResponseHTML(reply,guardianReplyIndex):`<p>${esc(t('Choose a question or ask about overdue invoices, revenue, deadlines, renewals or stock.'))}</p>`;}
function askGuardianAnswer(question){const focus=guardianIntent(question);guardianFocus=focus||'brief';const text=focus?guardianTextAnswer(question):t('Choose a question or ask about overdue invoices, revenue, deadlines, renewals or stock.');state.chat.push(askCreateReply(question,text));guardianReplyIndex=state.chat.length-1;save();renderPage();}
function askOpenAction(index){
 const reply=index===-1?{role:'assistant',text:t(askWelcome),actionIntent:'general'}:state.chat[index];if(!reply||reply.role!=='assistant'){toast(t('This answer is no longer available.'));return;}
 const kind=reply.actionIntent||AskActions.intent(reply.question,reply.text,guardianIntent(reply.question||reply.text)||''),options=AskActions.choices(kind);
 modal('Take action',`<div class="callout ask-answer-preview" data-user-content>${esc(reply.text)}</div>${selectField('Choose an action','askAction',options)}<div id="ask-action-record"></div><label class="field">${esc(t('Internal note (optional)'))}<textarea name="askNote" maxlength="1000" rows="3" placeholder="${esc(t('Add a note or describe your next step…'))}"></textarea></label><p class="muted">${esc(t('Notes stay with this answer. They are not added to customer messages.'))}</p><p class="muted">${esc(t('Continue opens the selected workspace or message draft for review. Nothing is sent automatically.'))}</p><p id="ask-action-error" role="alert"></p>`,f=>{
  try{
   const action=String(f.get('askAction')||''),note=String(f.get('askNote')||'').trim(),record=String(f.get('askRecord')||'');AskActions.validateAction(kind,action,note);
   if(index!==-1&&state.chat[index]!==reply)throw Error('This answer is no longer available.');
   let invoice,client;
   if(['invoice','reminder'].includes(action)){
    invoice=AskActions.sourceInvoices(reply,state.invoices||[]).find(d=>d.id===record);if(!invoice)throw Error('Choose an available source invoice.');
    if(action==='reminder'){if(!invoicePastDue(invoice))throw Error('This invoice is no longer past due. Review its current balance.');client=state.contacts.find(c=>c.id===invoice.contact&&!c.deletedAt);if(!client)throw Error('Choose a valid linked client before following up.');}
   }
   if(action==='message'){client=state.contacts.find(c=>c.id===record&&!c.deletedAt);if(!client)throw Error('Choose a valid linked client before following up.');}
   if(note){reply.notes=[...(reply.notes||[]),{text:note,at:new Date().toISOString()}];if(index===-1)state.chat.push(reply);save();}
   close();if(note)renderPage();
   if(action==='note'){renderPage();return;}
   if(action==='guide'){const sources=AskActions.sourceInvoices(reply,state.invoices||[]);taskGuideStart(sources.length===1?sources[0].contact:'',kind==='overdue'?'reminder':'quote');return;}
   if(action==='invoice'){documentDetail('invoices',invoice.id);return;}
   if(action==='reminder'){const context=documentMessageContext('invoices',invoice.id);context.summary+='\n'+t('Outstanding balance')+': '+money(invoiceBalance(invoice));communication(client.id,'Friendly payment reminder',context);return;}
   if(action==='message'){communication(client.id,'Write from scratch');return;}
   const destinations={overdue:'Business Guardian',guardian:'Business Guardian',reports:'Reports',payments:'Payments',invoices:'Invoices',products:'Products & services',branches:'Branches',appointments:'Appointments',clients:'CRM',work:'Work',pipeline:'Pipeline'};
   if(action==='overdue')guardianFocus='overdue';navigate(destinations[action]);
  }catch(err){const error=document.getElementById('ask-action-error');if(error)error.textContent=t(err.message);else toast(t(err.message));}
 },'Continue');
 const form=document.getElementById('modal-form');
 const update=()=>{const action=form.elements.askAction.value,box=document.getElementById('ask-action-record');let records=[];
  if(['invoice','reminder'].includes(action))records=AskActions.sourceInvoices(reply,state.invoices||[]).filter(d=>action!=='reminder'||invoicePastDue(d)).map(d=>[d.id,d.id+' · '+(state.contacts.find(c=>c.id===d.contact)?.name||t('Unknown customer'))+' · '+money(invoiceBalance(d))]);
  if(action==='message')records=state.contacts.filter(c=>!c.deletedAt).map(c=>[c.id,c.name]);
  box.innerHTML=['invoice','reminder','message'].includes(action)?selectField(action==='message'?'Customer':'Source invoice','askRecord',[['',t('Choose a record')],...records])+(records.length?'':`<p role="status">${esc(t('No matching records are available. Choose another action.'))}</p>`):'';
  const select=form.elements.askRecord;if(select)select.required=true;
  form.elements.askNote.required=action==='note';document.getElementById('ask-action-error').textContent='';
 };
 form.elements.askAction.addEventListener('change',update);update();
}
document.addEventListener('click',e=>{const button=e.target.closest('[data-ask-action]');if(button)askOpenAction(Number(button.dataset.askAction));});
