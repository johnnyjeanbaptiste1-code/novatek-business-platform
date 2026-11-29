export function planDraft(price,allowance,subscription=null){
 if(!price)return {};
 const amount=new Intl.NumberFormat('en-US',{style:'currency',currency:price.currency}).format(price.amount/100),cycle=price.interval==='year'?'year':'month';
 const result={plan:price.name+' · up to '+price.seats+' named users',fees:amount+' '+price.currency+' per '+cycle+'; plus applicable taxes.'+(price.private?' Private offer for this business only.':''),renewal:'Billed '+(cycle==='year'?'annually':'monthly')+'. Renewal amount: '+amount+' '+price.currency+' plus applicable taxes. Review cancellation terms below; paid checkout consent remains separate.'};
 if(subscription?.plan===price.plan&&subscription?.cycle===price.interval&&subscription.period_end){result.renewal+=' Current recorded billing period ends '+new Date(subscription.period_end*1000).toISOString().slice(0,10)+'.'+(subscription.cancel_at_end?' Cancellation is scheduled at period end.':' Confirm the actual renewal date and any existing discounts before sending.');}
 if(allowance)result.limits=allowance.storage+' GB standard storage; '+allowance.contacts.toLocaleString('en-US')+' contacts; '+allowance.ai.toLocaleString('en-US')+' AI actions per month after activation. Monthly allowances do not roll over. No automatic overages. Connected services and restricted-data storage require separate activation.';
 return result;
}
export function suggestedPrice(prices,subscription,checkout){
 const source=subscription?.plan&&['active','trialing','past_due'].includes(subscription.status)?subscription:checkout;
 if(!source)return null;
 const candidates=prices.filter(p=>p.plan===source.plan&&p.interval===source.cycle);
 // An eligible private offer does not prove which price was actually purchased.
 return candidates.length===1?candidates[0]:null;
}
