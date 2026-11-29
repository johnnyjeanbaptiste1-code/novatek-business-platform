// Provider-confirmed adjustments are held for bookkeeping review. They never
// erase the original receipt, reopen an invoice or authorize another charge.
export const adjustmentEvents=new Set(['charge.refunded','refund.created','refund.updated','refund.failed','charge.refund.updated','charge.dispute.created','charge.dispute.updated','charge.dispute.closed','charge.dispute.funds_withdrawn','charge.dispute.funds_reinstated']);
const id=value=>typeof value==='string'?value:value?.id;
export async function identifyAdjustment(stripe,event){
 const object=event.data?.object||{},dispute=event.type.startsWith('charge.dispute.');
 const chargeId=event.type==='charge.refunded'?object.id:id(object.charge);
 if(!/^ch_[A-Za-z0-9]+$/.test(chargeId||''))throw Error('Incomplete charge identity');
 const options={stripeAccount:event.account};
 const charge=await stripe.charges.retrieve(chargeId,{},options);
 if(charge.id!==chargeId||charge.livemode!==event.livemode||!/^pi_[A-Za-z0-9]+$/.test(id(charge.payment_intent)||''))throw Error('Invalid charge');
 let currentDispute=null;
 if(dispute){
  currentDispute=await stripe.disputes.retrieve(object.id,{},options);
  if(currentDispute.id!==object.id||id(currentDispute.charge)!==chargeId||currentDispute.livemode!==event.livemode)throw Error('Invalid dispute');
 }
 return {charge,currentDispute,paymentIntent:id(charge.payment_intent)};
}
export async function reconcileAdjustment(db,stripe,row,event,verified){
 const {charge,currentDispute}=verified,options={stripeAccount:row.account};
 if(!row.payment_json||charge.currency!==row.currency||charge.amount!==row.amount||!charge.paid||id(charge.payment_intent)!==row.payment_intent)throw Error('Adjustment does not match receipt');
 const refunds=[];let cursor;
 for(let page=0;page<20;page++){
  const list=await stripe.refunds.list({charge:charge.id,limit:100,...(cursor?{starting_after:cursor}:{})},options);
  if(!Array.isArray(list.data))throw Error('Incomplete refunds');
  for(const r of list.data){
   if(id(r.charge)!==charge.id||r.currency!==row.currency||!Number.isSafeInteger(r.amount)||r.amount<0||!['pending','requires_action','succeeded','failed','canceled'].includes(r.status))throw Error('Invalid refund');
   refunds.push({id:r.id,amount:r.amount,status:r.status,created:r.created});
  }
  if(!list.has_more)break;
  if(page===19||!list.data.length)throw Error('Refund history requires retry');
  cursor=list.data.at(-1).id;
 }
 const succeeded=refunds.filter(r=>r.status==='succeeded').reduce((n,r)=>n+r.amount,0);
 if(succeeded>row.amount||new Set(refunds.map(r=>r.id)).size!==refunds.length)throw Error('Inconsistent refunds');
 const payment=JSON.parse(row.payment_json),prior=payment.providerReview||{};
 const disputes={...prior.disputes};
 if(currentDispute){
  if(!Number.isSafeInteger(currentDispute.amount)||currentDispute.amount<0||currentDispute.currency!==row.currency)throw Error('Invalid dispute amount');
  disputes[currentDispute.id]={id:currentDispute.id,amount:currentDispute.amount,status:currentDispute.status};
 }
 payment.providerReview={required:true,charge:charge.id,refunds,refundedCents:succeeded,disputed:charge.disputed===true,disputes,checked:new Date().toISOString()};
 await db.prepare('UPDATE novatek_merchant_checkouts SET payment_json=?,review_reason=? WHERE id=?').bind(JSON.stringify(payment),'Stripe refund or dispute requires bookkeeping review. Original receipt retained; do not collect again.',row.id).run();
 return payment;
}
