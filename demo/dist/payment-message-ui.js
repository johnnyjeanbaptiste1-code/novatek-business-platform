function paymentComposerSetup(){
 const input=document.getElementById('invoice-payment-link');if(!input)return;
 const ctx=messageContext,customer=document.querySelector('[name=messageContact]')?.value;
 const mode=ctx.paymentPurpose||(['invoices','quotes'].includes(ctx.type)||ctx.paymentLink?'customer':'none');
 input.closest('fieldset').querySelector('legend').insertAdjacentHTML('afterend',selectField('Payment purpose','paymentPurpose',[['none',t('No payment request')],['customer',t('Customer invoice or quote')],...((isNovaTekSender()||window.nvAccount?.entitlement?.unlimited)?[['subscription',t('NovaTek platform subscription')]]:[])],mode));
 input.closest('label').insertAdjacentHTML('beforebegin','<div id="payment-document-picker"></div>');
 const old=document.getElementById('insert-payment-link');if(old)old.textContent=t('Update payment link');
 paymentDocumentPicker(customer);syncComposerPayment(false);
}
function paymentDocumentPicker(customer){
 const target=document.getElementById('payment-document-picker');if(!target)return;
 const records=['invoices','quotes'].flatMap(type=>(state[type]||[]).filter(d=>!d.deletedAt&&((d.contact&&d.contact===customer)||(d.clientContact?.contactId&&d.clientContact.contactId===customer)||(messageContext.type===type&&messageContext.id===d.id))).map(d=>[type+':'+d.id,(type==='invoices'?t('Invoice'):t('Quote'))+' '+d.id+' · '+money(type==='invoices'?paymentRemaining(d):total(d))]));
 const selected=['invoices','quotes'].includes(messageContext.type)?messageContext.type+':'+messageContext.id:'';
 target.innerHTML=selectField('Invoice or quote','paymentDocument',[['',t('Use a manually verified link')],...records],selected);
}
function syncComposerPayment(blockInvalid=true){
 const input=document.getElementById('invoice-payment-link'),body=document.getElementById('message-body');if(!input||!body)return true;
 const purpose=document.querySelector('[name=paymentPurpose]')?.value||'customer',status=document.getElementById('payment-link-status');
 let link='',error='';messageContext.paymentPurpose=purpose;
 if(purpose==='subscription')link='https://demo.novatekbusinesssolutions.com/auth.html?next=Billing';
 if(purpose==='customer'){
  const raw=input.value.trim();link=raw?validInvoicePaymentLink(raw):'';
  if(raw&&!link)error='Enter a valid HTTPS Stripe payment or invoice link.';
  if(['invoices','quotes'].includes(messageContext.type)){
   const doc=state[messageContext.type]?.find(d=>d.id===messageContext.id);
   const customer=document.querySelector('[name=messageContact]')?.value;
   if(!doc||doc.deletedAt||((doc.contact||doc.clientContact?.contactId)&&!messageContext.recipient&&(doc.contact||doc.clientContact.contactId)!==customer))error='This document is no longer available for this customer.';
   else if(messageContext.type==='invoices'&&!PaymentMessages.collectableDocument(doc,paymentRemaining(doc)))error='This invoice has no collectible balance. Remove the payment request before sending.';
  }
 }
 input.disabled=purpose!=='customer';input.closest('label').hidden=purpose!=='customer';document.getElementById('payment-document-picker').hidden=purpose!=='customer';document.getElementById('insert-payment-link').hidden=purpose!=='customer';
 if(error){status.textContent=t(error);if(blockInvalid){toast(t(error));return false}return true}
 body.value=signedMessage(PaymentMessages.paymentMessage(body.value,{previous:messageContext.managedPaymentLink||messageContext.paymentLink||'',link:link||'',language:messageDraftLanguage,subscription:purpose==='subscription',signature:businessMessageSignature()}));
 messageContext.managedPaymentLink=link||'';messageContext.paymentLink=purpose==='customer'?link||'':'';
 status.textContent=t(purpose==='subscription'?'Subscription link included. The recipient signs in and selects a plan; opening the link does not charge them.':link?'Payment link included automatically. Preview it and confirm the merchant and remaining balance before sending.':purpose==='customer'?'No payment link saved. Add a Stripe link created for this business and amount.':'No payment request included.');
 let preview=document.getElementById('payment-page-preview');if(!preview){preview=document.createElement('a');preview.id='payment-page-preview';preview.target='_blank';preview.rel='noopener noreferrer';status.after(preview)}preview.textContent=t('Preview payment page');preview.hidden=!link;if(link)preview.href=link;else preview.removeAttribute('href');
 return true;
}
function persistComposerPaymentLink(){
 if(messageContext.paymentPurpose!=='customer'||!['invoices','quotes'].includes(messageContext.type))return;
 const doc=state[messageContext.type]?.find(d=>d.id===messageContext.id);
 if(doc)doc.paymentLink=messageContext.paymentLink||'';
}
document.addEventListener('change',e=>{
 if(e.target.name==='paymentDocument'){
  const oldLink=messageContext.managedPaymentLink||messageContext.paymentLink||'';
  const value=e.target.value,pos=value.indexOf(':');
  if(pos>0){const type=value.slice(0,pos),id=value.slice(pos+1);messageContext={...messageContext,...documentMessageContext(type,id),managedPaymentLink:oldLink,paymentPurpose:'customer'};document.getElementById('invoice-payment-link').value=messageContext.paymentLink||''}
  else {delete messageContext.type;delete messageContext.id;delete messageContext.summary;messageContext.paymentLink='';document.getElementById('invoice-payment-link').value=''}
  syncComposerPayment(false);
 }
 if(e.target.name==='messageContact'){
  const previous=messageContext.managedPaymentLink||messageContext.paymentLink||'';
  messageContext={subscriberMessage:messageContext.subscriberMessage,managedPaymentLink:previous,paymentPurpose:'none'};
  document.querySelector('[name=paymentPurpose]').value='none';document.getElementById('invoice-payment-link').value='';paymentDocumentPicker(e.target.value);syncComposerPayment(false);
 }
 if(['paymentPurpose','messageLanguage'].includes(e.target.name)||e.target.id==='invoice-payment-link')syncComposerPayment(false);
});
