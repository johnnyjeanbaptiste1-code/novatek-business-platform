const fail=m=>{throw Error(m)};
export function fulfillment(p,{branches=[],companyId='',requestBranchId='',physical=true}={}){
 const mode=p.fulfillmentMode||'Pickup at this store';
 if(!['Pickup at this store','Pickup at another location','Delivery','Service only'].includes(mode)||physical&&mode==='Service only')fail('Choose pickup or delivery for physical products.');
 const location=mode==='Pickup at this store'?requestBranchId:String(p.fulfillmentBranchId||requestBranchId);
 if(branches.length&&!branches.some(b=>b.id===location&&!b.archived&&b.companyId===companyId))fail('Choose an active location in the same company.');
 if(mode==='Pickup at another location'&&(!location||location===requestBranchId))fail('Choose a different pickup location.');
 const address=String(p.deliveryAddress||'').trim().slice(0,1000),fee=Number(p.deliveryFee||0);
 if(mode==='Delivery'&&address.length<8)fail('Enter a complete delivery address.');
 if(!Number.isFinite(fee)||fee<0||fee>1000000)fail('Enter a valid delivery fee.');
 return {fulfillmentMode:mode,fulfillmentBranchId:location,deliveryAddress:mode==='Delivery'?address:'',deliveryFee:mode==='Delivery'?Math.round(fee*100):0,deliveryInstructions:String(p.deliveryInstructions||'').trim().slice(0,1000)};
}
