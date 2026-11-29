// A quote helper only. No sending endpoint or billing entitlement is enabled.
// Provider prices must come from a verified server-side rate card, never user input.
export const messagingAllowances=Object.freeze({Starter:{sms:25,whatsapp:10},Growth:{sms:50,whatsapp:25},Business:{sms:100,whatsapp:50},Team:{sms:200,whatsapp:100}});
export function messagingQuote({channel,units,rateVerified=false,providerCostMicros,carrierCostMicros=0,categoryCostMicros=0,paymentFeeBps=600}){
 if(!rateVerified)throw new Error('A current route and category quote is required.');
 if(!['sms','whatsapp'].includes(channel)||!Number.isSafeInteger(units)||units<1||units>100000)throw new Error('Invalid channel or quantity.');
 const costs=[providerCostMicros,carrierCostMicros,categoryCostMicros];
 if(costs.some(n=>!Number.isSafeInteger(n)||n<0)||!Number.isInteger(paymentFeeBps)||paymentFeeBps<0||paymentFeeBps>=5000)throw new Error('Invalid cost basis.');
 const costMicros=costs.reduce((a,b)=>a+b,0)+2000; // Operating reserve: assumption to validate.
 const denominator=5000-paymentFeeBps; // Target 50% variable contribution after payment reserve.
 const floor=Math.ceil((costMicros*10000/denominator)/1000)*1000;
 const unitMicros=Math.max(channel==='sms'?40000:20000,floor);
 if(!Number.isSafeInteger(unitMicros*units))throw new Error('Quote exceeds supported size.');
 return {unitMicros,totalMicros:unitMicros*units,currency:'USD',units,chargeEnabled:false};
}
