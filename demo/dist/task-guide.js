let taskGuideSession=null,taskGuideLoadedKey='';
const taskGuideCopy={
 'Guide me':['Guidez-moi','Gide m','Guíame'],
 'Choose a goal. Finish one task.':['Choisissez un objectif. Terminez une tâche.','Chwazi yon objektif. Fini yon travay.','Elige un objetivo. Completa una tarea.'],
 'Keep the right customer selected and see the next step as you work.':['Gardez le bon client sélectionné et suivez la prochaine étape.','Kenbe bon kliyan an chwazi epi wè pwochen etap la pandan w ap travay.','Mantén seleccionado al cliente correcto y sigue el próximo paso.'],
 'Prepare a quote':['Préparer un devis','Prepare yon devi','Preparar una cotización'],
 'Prepare an invoice':['Préparer une facture','Prepare yon fakti','Preparar una factura'],
 'Request missing documents':['Demander les documents manquants','Mande dokiman ki manke yo','Solicitar documentos faltantes'],
 'Follow up on an unpaid invoice':['Relancer une facture impayée','Fè swivi yon fakti ki poko peye','Dar seguimiento a una factura pendiente'],
 'Choose a goal':['Choisir un objectif','Chwazi yon objektif','Elegir un objetivo'],
 'Choose a customer':['Choisir un client','Chwazi yon kliyan','Elegir un cliente'],
 'Add a customer first':['Ajouter un client','Ajoute yon kliyan anvan','Añadir un cliente primero'],
 'Start guide':['Démarrer le guide','Kòmanse gid la','Iniciar guía'],
 'Change task':['Changer de tâche','Chanje travay','Cambiar tarea'],
 'Close guide':['Fermer le guide','Fèmen gid la','Cerrar guía'],
 'Next step':['Prochaine étape','Pwochen etap','Próximo paso'],
 'Refresh progress':['Actualiser la progression','Mete pwogrè a ajou','Actualizar progreso'],
 'View steps':['Voir les étapes','Wè etap yo','Ver pasos'],
 'Saved steps':['Étapes enregistrées','Etap ki anrejistre','Pasos guardados'],
 'Draft saved for this customer':['Brouillon enregistré pour ce client','Bouyon anrejistre pou kliyan sa a','Borrador guardado para este cliente'],
 'Open saved work':['Ouvrir le travail enregistré','Louvri travay ki anrejistre a','Abrir trabajo guardado'],
 'Nothing is sent or charged by this guide. Review saved work before sharing.':['Ce guide ne transmet rien et ne facture rien. Vérifiez avant de partager.','Gid sa a pa voye anyen ni pran peman. Revize travay la anvan w pataje li.','Esta guía no envía ni cobra nada. Revisa el trabajo antes de compartirlo.'],
 'Progress follows saved records in this tab. Closing the guide does not delete your work.':['La progression suit les données enregistrées dans cet onglet. Fermer le guide ne supprime pas votre travail.','Pwogrè a suiv dosye ki anrejistre nan onglet sa a. Fèmen gid la pa efase travay ou.','El progreso sigue los registros guardados en esta pestaña. Cerrar la guía no elimina tu trabajo.'],
 'Select the customer this task belongs to.':['Sélectionnez le client concerné.','Chwazi kliyan travay sa a konsène a.','Selecciona al cliente de esta tarea.'],
 'Review products or services':['Vérifier les produits ou services','Revize pwodwi oswa sèvis','Revisar productos o servicios'],
 'Add a product or service with a reviewed price before preparing the document.':['Ajoutez un produit ou service avec un prix vérifié avant de préparer le document.','Ajoute yon pwodwi oswa sèvis ak yon pri verifye anvan w prepare dokiman an.','Añade un producto o servicio con un precio revisado antes de preparar el documento.'],
 'Review items, prices and customer details, then save the draft.':['Vérifiez les articles, prix et coordonnées, puis enregistrez le brouillon.','Revize atik, pri ak enfòmasyon kliyan an, epi anrejistre bouyon an.','Revisa los artículos, precios y datos del cliente; luego guarda el borrador.'],
 'Review contact details':['Vérifier les coordonnées','Revize enfòmasyon kontak yo','Revisar datos de contacto'],
 'Save an email address or phone number for this customer.':['Enregistrez une adresse e-mail ou un numéro de téléphone pour ce client.','Anrejistre yon adrès imèl oswa nimewo telefòn pou kliyan sa a.','Guarda un correo electrónico o teléfono para este cliente.'],
 'Choose an outstanding invoice':['Choisir une facture impayée','Chwazi yon fakti ki poko peye','Elegir una factura pendiente'],
 'Select an unpaid invoice for this customer. Recheck its balance before following up.':['Sélectionnez une facture impayée de ce client et revérifiez son solde.','Chwazi yon fakti kliyan sa a poko peye. Verifye balans li anvan swivi.','Selecciona una factura pendiente de este cliente y comprueba su saldo.'],
 'Prepare and save the message':['Préparer et enregistrer le message','Prepare epi anrejistre mesaj la','Preparar y guardar el mensaje'],
 'List the exact missing documents, review the draft and save it.':['Indiquez les documents manquants, vérifiez le brouillon et enregistrez-le.','Site egzakteman dokiman ki manke yo, revize bouyon an epi anrejistre li.','Indica los documentos faltantes, revisa el borrador y guárdalo.'],
 'Review the amount, recipient and wording, then save the reminder.':['Vérifiez le montant, le destinataire et le texte, puis enregistrez la relance.','Revize montan, moun k ap resevwa a ak tèks la, epi anrejistre rapèl la.','Revisa el importe, destinatario y texto; luego guarda el recordatorio.'],
 'List the missing documents':['Lister les documents manquants','Site dokiman ki manke yo','Indicar documentos faltantes'],
 'Only list documents this customer needs to provide.':['Indiquez uniquement les documents que ce client doit fournir.','Site sèlman dokiman kliyan sa a bezwen bay.','Indica solo los documentos que este cliente debe proporcionar.'],
 'Review draft':['Vérifier le brouillon','Revize bouyon an','Revisar borrador'],
 'Choose a current customer.':['Choisissez un client existant.','Chwazi yon kliyan ki egziste.','Elige un cliente actual.'],
 'Choose a goal to continue.':['Choisissez un objectif pour continuer.','Chwazi yon objektif pou kontinye.','Elige un objetivo para continuar.'],
 'This step is unavailable with your current access.':['Cette étape est indisponible avec vos accès actuels.','Etap sa a pa disponib ak aksè ou genyen an.','Este paso no está disponible con tu acceso actual.'],
 'The records changed. Review the next step again.':['Les données ont changé. Revérifiez la prochaine étape.','Dosye yo chanje. Revize pwochen etap la ankò.','Los registros cambiaron. Revisa el próximo paso de nuevo.'],
 'No outstanding invoices for this customer.':['Aucune facture impayée pour ce client.','Pa gen fakti kliyan sa a ki poko peye.','No hay facturas pendientes para este cliente.'],
 'This guide is for your own business workspace.':['Ce guide concerne votre propre espace entreprise.','Gid sa a se pou espas pwòp biznis ou.','Esta guía es para tu propio espacio de negocio.']
};
function taskGuideText(s){return state.lang==='en'?s:taskGuideCopy[s]?.[{fr:0,ht:1,es:2}[state.lang]]||t(s);}
function taskGuideKey(){return window.nvStorageKey('task-guide:'+JSON.stringify([state.businessProfile?.id||'',state.business,state.industry,typeof branchOwner==='function'?branchOwner():'']));}
function taskGuideOwnWorkspace(){return typeof flowSameWorkspace!=='function'||flowSameWorkspace();}
function taskGuideRead(){const key=taskGuideKey();if(key!==taskGuideLoadedKey){taskGuideLoadedKey=key;taskGuideSession=null;try{const s=JSON.parse(sessionStorage.getItem(key));if(window.TaskGuideModel.validSession(s))taskGuideSession=s;}catch{}}return taskGuideSession;}
function taskGuideStore(s){taskGuideLoadedKey=taskGuideKey();taskGuideSession=s;try{if(s)sessionStorage.setItem(taskGuideLoadedKey,JSON.stringify(s));else sessionStorage.removeItem(taskGuideLoadedKey);}catch{}}
function taskGuideAllowed(route){return taskGuideOwnWorkspace()&&nvMenuAllows(route);}
function taskGuidePlan(){return window.TaskGuideModel.plan(state,taskGuideRead(),{balance:invoiceBalance,allowed:taskGuideAllowed,canEdit:uxRole()!=='Viewer'&&taskGuideOwnWorkspace()});}
function taskGuidePanel(){
 if(!taskGuideOwnWorkspace())return '';
 const p=taskGuidePlan(),txt=s=>esc(taskGuideText(s));
 if(!p)return page==='Today'&&uxRole()!=='Viewer'?`<section class="panel task-guide-intro"><div><h2>${txt('Choose a goal. Finish one task.')}</h2><p>${txt('Keep the right customer selected and see the next step as you work.')}</p></div><button type="button" class="primary" data-task-guide="start">${txt('Guide me')} →</button></section>`:'';
 const next=p.next,blocked=next?.blocked;
 return `<section class="panel task-guide" aria-label="${txt('Guide me')}"><div class="task-guide-heading"><div><small>${txt('Guide me')} · ${txt(p.goal.label)}</small><h2>${p.client?esc(p.client.name):txt('Choose a customer')}</h2></div><div class="actions"><button type="button" data-task-guide="start">${txt('Change task')}</button><button type="button" data-task-guide="stop">${txt('Close guide')}</button></div></div><div class="task-guide-next"><div><strong>${txt(next?next.label:'Draft saved for this customer')}</strong><p>${txt(blocked?'This step is unavailable with your current access.':next?next.help:'Nothing is sent or charged by this guide. Review saved work before sharing.')}</p></div><button type="button" class="primary" data-task-guide="${next?'next':'result'}" ${blocked||!p.canEdit?'disabled':''}>${txt(next?'Next step':'Open saved work')} →</button></div><div class="task-guide-progress"><progress max="${p.steps.length}" value="${p.done}" aria-label="${txt('Saved steps')}"></progress><span>${p.done}/${p.steps.length} · ${txt('Saved steps')}</span><button type="button" data-task-guide="refresh">${txt('Refresh progress')}</button></div><details><summary>${txt('View steps')}</summary><ol>${p.steps.map(s=>`<li ${next?.id===s.id?'aria-current="step"':''}>${s.done?'✓':'○'} ${txt(s.label)}</li>`).join('')}</ol><p class="muted">${txt('Progress follows saved records in this tab. Closing the guide does not delete your work.')}</p></details></section>`;
}
function taskGuideRefresh(){const host=document.getElementById('task-guide-host');if(host)host.innerHTML=taskGuidePanel();}
function taskGuideStart(clientId='',goal='quote'){
 if(!taskGuideOwnWorkspace()||uxRole()==='Viewer'){toast(taskGuideText('This step is unavailable with your current access.'));return;}
 const old=taskGuideRead(),options=window.TaskGuideModel.goals.filter(g=>taskGuideAllowed(g.route)&&taskGuideAllowed('CRM'));
 if(!options.length){toast(taskGuideText('This step is unavailable with your current access.'));return;}
 modal(taskGuideText('Guide me'),`<p>${esc(taskGuideText('Keep the right customer selected and see the next step as you work.'))}</p>${selectField(taskGuideText('Choose a goal'),'guideGoal',options.map(g=>[g.id,taskGuideText(g.label)]),old?.goal||goal)}${selectField(taskGuideText('Choose a customer'),'guideClient',[['',taskGuideText('Add a customer first')],...window.TaskGuideModel.clients(state).map(c=>[c.id,c.name])],clientId||old?.clientId||'')}<p>${esc(taskGuideText('Nothing is sent or charged by this guide. Review saved work before sharing.'))}</p><p role="alert" id="task-guide-error"></p>`,f=>{
  try{if(uxRole()==='Viewer'||!taskGuideOwnWorkspace()||!options.some(g=>g.id===f.get('guideGoal')&&taskGuideAllowed(g.route)))throw Error('This step is unavailable with your current access.');taskGuideStore(window.TaskGuideModel.start(state,{goal:f.get('guideGoal'),clientId:f.get('guideClient'),id:uid()}));close();renderPage();document.getElementById('task-guide-host')?.scrollIntoView({block:'start'});}catch(e){document.getElementById('task-guide-error').textContent=taskGuideText(e.message);}
 },taskGuideText('Start guide'));
}
function taskGuideSelectClient(){
 const s=taskGuideRead(),identity=s?.id;if(!s)return;
 modal(taskGuideText('Choose a customer'),selectField(taskGuideText('Choose a customer'),'guideClient',[['',t('Choose a record')],...window.TaskGuideModel.clients(state).map(c=>[c.id,c.name])],s.clientId)+`<button type="button" data-task-guide="add-client">${esc(taskGuideText('Add a customer first'))}</button>`,f=>{
  if(taskGuideRead()?.id!==identity||!taskGuideAllowed('CRM')||uxRole()==='Viewer'){toast(taskGuideText('This step is unavailable with your current access.'));return;}
  const id=f.get('guideClient');if(!window.TaskGuideModel.clients(state).some(c=>c.id===id)){toast(taskGuideText('Choose a current customer.'));return;}
  taskGuideStore(window.TaskGuideModel.start(state,{goal:s.goal,clientId:id,id:uid()}));close();renderPage();
 },t('Continue'));
}
function taskGuideNext(){
 const p=taskGuidePlan(),s=taskGuideRead(),next=p?.next;if(!next||next.blocked||!p.canEdit){toast(taskGuideText('This step is unavailable with your current access.'));return;}
 if(next.id==='client'){taskGuideSelectClient();return;}
 if(next.id==='catalog'){navigate('Products & services');return;}
 if(next.id==='contact'){contactForm(p.client);return;}
 if(next.id==='document'){quickClientDocument(p.goal.id==='quote'?'quotes':'invoices',p.client.id);return;}
 if(next.id==='invoice'){
  const rows=window.TaskGuideModel.openInvoices(state,p.client.id,invoiceBalance),identity=s.id;
  modal(taskGuideText('Choose an outstanding invoice'),rows.length?selectField(taskGuideText('Choose an outstanding invoice'),'guideInvoice',rows.map(d=>[d.id,d.id+' · '+money(invoiceBalance(d))])):`<p>${esc(taskGuideText('No outstanding invoices for this customer.'))}</p>`,rows.length?f=>{const current=taskGuidePlan();if(taskGuideRead()?.id!==identity||current?.next?.id!=='invoice'||current.next.blocked||!window.TaskGuideModel.openInvoices(state,current.client.id,invoiceBalance).some(d=>d.id===f.get('guideInvoice'))){toast(taskGuideText('The records changed. Review the next step again.'));return;}taskGuideStore({...taskGuideRead(),invoiceId:f.get('guideInvoice')});close();renderPage();}:null,t('Continue'));return;
 }
 if(next.id==='message'&&s.goal==='documents'){
  const identity=s.id;
  modal(taskGuideText('List the missing documents'),`<label class="field">${esc(taskGuideText('List the missing documents'))}<textarea name="guideMissing" required maxlength="1500" rows="4"></textarea></label><p>${esc(taskGuideText('Only list documents this customer needs to provide.'))}</p>`,f=>{const current=taskGuidePlan();if(taskGuideRead()?.id!==identity||current?.next?.id!=='message'||current.next.blocked){toast(taskGuideText('The records changed. Review the next step again.'));return;}const summary=String(f.get('guideMissing')||'').trim();if(!summary)return;communication(current.client.id,'Document request',{recipient:{...current.client,contactId:current.client.id},summary,source:'Guide me',taskGuideId:identity});},taskGuideText('Review draft'));return;
 }
 if(next.id==='message'){
  const invoice=window.TaskGuideModel.openInvoices(state,p.client.id,invoiceBalance).find(d=>d.id===s.invoiceId);if(!invoice){taskGuideRefresh();return;}
  const context=documentMessageContext('invoices',invoice.id);context.taskGuideId=s.id;context.summary+='\n'+t('Outstanding balance')+': '+money(invoiceBalance(invoice));communication(p.client.id,'Friendly payment reminder',context);
 }
}
function taskGuideResult(){const p=taskGuidePlan();if(!p?.complete||!p.result||!p.canEdit||!taskGuideAllowed(p.goal.route)){taskGuideRefresh();return;}if(['quote','invoice'].includes(p.goal.id))documentDetail(p.goal.id==='quote'?'quotes':'invoices',p.result.id);else navigate('Email');}
document.addEventListener('click',e=>{const b=e.target.closest('[data-task-guide]');if(!b)return;const a=b.dataset.taskGuide;if(a==='start')taskGuideStart();if(a==='stop'){taskGuideStore(null);taskGuideRefresh();}if(a==='refresh')taskGuideRefresh();if(a==='next')taskGuideNext();if(a==='result')taskGuideResult();if(a==='add-client'&&taskGuideAllowed('CRM')&&uxRole()!=='Viewer')contactForm();});
document.addEventListener('close',e=>{if(e.target.id==='modal')taskGuideRefresh();},true);
window.nvUiDictionary??={};for(const [key,values]of Object.entries(taskGuideCopy)){window.nvUiDictionary[key]={...(window.nvUiDictionary[key]||{}),fr:values[0],ht:values[1],es:values[2]};}
