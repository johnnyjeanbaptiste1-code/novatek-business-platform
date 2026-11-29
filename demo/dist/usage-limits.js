// Structured server codes distinguish subscription limits from temporary safety caps.
window.nvUsageLimitKind=data=>['usage_limit_reached','trial_expired','workspace_allowance_reached'].includes(data?.code)?'plan':data?.code==='service_limit_reached'?'service':null;
window.nvUsageError=function(data,fallback){
 const kind=window.nvUsageLimitKind(data);
 if(kind)window.nvShowUsageLimit(data,kind);
 return new Error(data?.error||fallback);
};
window.nvShowUsageLimit=function(data,kind=window.nvUsageLimitKind(data)){
 if(!kind)return;
 const tr=value=>window.nvTranslate?window.nvTranslate(value,window.nvUiLanguage||document.documentElement.lang||'en'):value;
 const existing=document.getElementById('usage-limit-dialog');if(existing?.open)return;
 existing?.remove();const previous=document.activeElement,dialog=document.createElement('dialog');dialog.id='usage-limit-dialog';dialog.setAttribute('aria-labelledby','usage-limit-title');dialog.setAttribute('aria-describedby','usage-limit-description');
 dialog.style.cssText='width:min(460px,calc(100vw - 32px));max-height:85vh;overflow:auto;padding:28px;border:1px solid #b9d9d8;border-radius:20px;color:#163647;background:white;box-shadow:0 20px 80px #082c3b55';
 const title=document.createElement('h2');title.id='usage-limit-title';title.textContent=tr(kind==='service'?'Sending temporarily paused':data.code==='trial_expired'?'Your free trial has ended':'You’ve reached your usage limit');
 const description=document.createElement('p');description.id='usage-limit-description';description.textContent=tr(kind==='plan'?'Review the available plans to upgrade or change your plan. No payment is made until you confirm.':'A service safety limit has been reached. Changing plans will not remove this limit. Please try again later or contact support.');
 const detail=document.createElement('p');detail.textContent=tr(data.error||'');
 const note=document.createElement('p');note.textContent=tr('Your current form stays open. Plan options open in a separate tab.');
 const actions=document.createElement('div');actions.style.cssText='display:flex;flex-wrap:wrap;gap:12px;margin-top:20px';
 const link=document.createElement('a');link.href=kind==='plan'?'/?view=Billing':'/landing/contact.html';link.target='_blank';link.rel='noopener';link.textContent=tr(kind==='plan'?'Upgrade or change plan':'Contact support');link.style.cssText='background:#087c79;color:white;padding:12px 16px;border-radius:8px;text-decoration:none';
 const close=document.createElement('button');close.type='button';close.textContent=tr('Not now');close.style.cssText='padding:12px 16px;border-radius:8px';close.onclick=()=>dialog.close();
 actions.append(link,close);dialog.append(title,detail,description,note,actions);dialog.addEventListener('close',()=>{dialog.remove();if(previous?.isConnected)previous.focus()});document.body.append(dialog);dialog.showModal();close.focus();
};
