function merchantInvoiceActions(type,d){
 if(type==='invoices'&&(state.payments||[]).some(p=>p.invoice===d.id&&p.providerReview?.required))return merchantReviewNotice(d.id);
 if(type!=='invoices'||window.nvDemoOnly||paymentRemaining(d)<=0)return '';
 return `<section class="callout"><strong>${t('Collect through your Stripe account')}</strong><p>${t('Prepare a secure link for the saved invoice balance. Activation is required. No card is charged here.')}</p><div class="actions"><button type="button" data-merchant-invoice="${esc(d.id)}">${t('Prepare payment link')}</button><button type="button" data-merchant-cancel="${esc(d.id)}">${t('Cancel active payment link')}</button><a href="/merchant-payments.html" target="_blank" rel="noopener">${t('Review Stripe connection')}</a></div></section>`;
}
function merchantReviewNotice(invoice){
 const rows=(state.payments||[]).filter(p=>p.providerReview?.required&&(!invoice||p.invoice===invoice));
 if(!rows.length||window.nvDemoOnly)return '';
 return `<section class="callout" role="status"><strong>${t('Stripe adjustment: bookkeeping review required')}</strong><p>${t('Original receipts are retained. Refunds and disputes below are not yet posted to the financial reports. Review them before relying on totals or collecting again.')}</p><details><summary>${t('Review payment adjustments')}</summary>${rows.map(p=>`<p><strong>${esc(p.invoice)}</strong> · ${t('Original payment')}: ${money(p.amount)} · ${t('Confirmed refunds')}: ${money(p.providerReview.refundedCents/100)}<br>${(p.providerReview.refunds||[]).map(r=>esc(r.id)+' · '+esc(r.status)+' · '+money(r.amount/100)).join('<br>')}${Object.values(p.providerReview.disputes||{}).map(r=>'<br>'+esc(r.id)+' · '+esc(r.status)+' · '+money(r.amount/100)).join('')}</p>`).join('')}</details><a href="/merchant-payments.html" target="_blank" rel="noopener">${t('Review Stripe connection')}</a></section>`;
}
async function merchantInvoiceRequest(action,invoice){
 if(window.nvDemoOnly||isOffline())throw Error(t('Sign in online to prepare a payment link.'));
 const response=await fetch('/api/merchant-invoices/'+action,{method:'POST',headers:{...await window.nvAuthHeaders(),'Content-Type':'application/json'},body:JSON.stringify({invoice,reviewed:true}),cache:'no-store'});
 const value=await response.json();if(!response.ok)throw Error(value.error||t('Payment connection unavailable.'));return value;
}
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-merchant-invoice],[data-merchant-cancel]');if(!button)return;
 const cancel=button.hasAttribute('data-merchant-cancel'),id=button.dataset.merchantInvoice||button.dataset.merchantCancel,d=state.invoices.find(i=>i.id===id);if(!d)return;
 modal(cancel?'Cancel active payment link':'Prepare payment link',`<p><strong>${esc(d.id)}</strong> · ${money(paymentRemaining(d))}</p><p>${t(cancel?'An unused checkout will be expired in Stripe. A processing or completed payment cannot be cancelled here.':'The link uses this business’s connected Stripe account and the synchronized remaining balance. It expires after one hour. Wait for confirmed payment before recording money manually.')}</p><p>${t('No message is sent automatically.')}</p><label><input type="checkbox" name="reviewed" required> ${t('I reviewed this invoice and its payment destination.')}</label>`,async()=>{
  const submit=document.querySelector('#modal-form button[type=submit]');submit.disabled=true;
  try{
   if(!cancel){await syncWorkspace();if(syncError||syncConflict||pendingSync())throw Error(t('Synchronize the invoice before preparing its payment link.'))}
   const result=await merchantInvoiceRequest(cancel?'cancel':'checkout',id);
   if(result.url){
    const url=validInvoicePaymentLink(result.url);if(!url)throw Error(t('Payment connection unavailable.'));
    d.paymentLink=url;d.paymentLinkExpires=result.expires;save();close();documentDetail('invoices',id);toast('Payment link prepared. Review before sharing.');
   }else{if(cancel){d.paymentLink='';delete d.paymentLinkExpires;save()}close();await syncWorkspace();documentDetail('invoices',id);toast(result.status==='paid'?'Payment confirmed by Stripe.':'Payment link status: '+result.status)}
  }catch(error){toast(error.message);submit.disabled=false}
 },cancel?'Cancel payment link':'Prepare link');
});
