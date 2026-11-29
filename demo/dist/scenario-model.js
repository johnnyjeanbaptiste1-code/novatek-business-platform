const finite=(n,min,max)=>Number.isFinite(Number(n))&&Number(n)>=min&&Number(n)<=max;
export const neutral=()=>({price:0,volume:0,unitCost:0,fixed:0,collection:0,oneOff:0});
export function calculate(base,change=neutral()){
 for(const k of ['revenue','fixed'])if(!finite(base[k],0,1e12))throw Error('Enter valid non-negative baseline amounts.');
 if(!finite(base.cash,-1e12,1e12)||!finite(base.variableRate,0,100)||!finite(base.collectionRate,0,100))throw Error('Enter valid cash and percentage assumptions.');
 for(const k of ['price','volume','unitCost','fixed'])if(!finite(change[k],-100,300))throw Error('Changes must be between -100% and 300%.');
 if(!finite(change.collection,-100,100)||!finite(change.oneOff,0,1e12))throw Error('Enter valid collection and spending assumptions.');
 const revenue=base.revenue*(1+change.price/100)*(1+change.volume/100),variable=base.revenue*base.variableRate/100*(1+change.volume/100)*(1+change.unitCost/100),fixed=base.fixed*(1+change.fixed/100),profit=revenue-variable-fixed;
 const collectionRate=Math.min(100,Math.max(0,base.collectionRate+change.collection)),receipts=revenue*collectionRate/100,cashChange=receipts-variable-fixed,closingCash=base.cash+cashChange-change.oneOff,margin=revenue?profit/revenue*100:null,contribution=revenue?1-variable/revenue:0,breakEven=contribution>0?fixed/contribution:null;
 return {revenue,variable,fixed,profit,collectionRate,receipts,cashChange,closingCash,margin,breakEven,months:Array.from({length:6},(_,i)=>({month:i+1,cash:base.cash+cashChange*(i+1)-change.oneOff}))};
}
export function sensitivity(base,change,metric='profit',step=10){
 const result=calculate(base,change),labels={price:'Selling price',volume:'Sales volume',unitCost:'Variable unit cost',fixed:'Fixed expenses',collection:'Collection rate'};
 return Object.keys(labels).filter(k=>metric==='closingCash'||k!=='collection').map(key=>{const low={...change},high={...change};if(key==='collection'){low[key]=Math.max(-100,change[key]-step);high[key]=Math.min(100,change[key]+step)}else{low[key]=Math.max(-100,(1+change[key]/100)*(1-step/100)*100-100);high[key]=Math.min(300,(1+change[key]/100)*(1+step/100)*100-100)}return {key,label:labels[key],low:calculate(base,low)[metric],high:calculate(base,high)[metric],center:result[metric]}}).sort((a,b)=>Math.abs(b.high-b.low)-Math.abs(a.high-a.low));
}
export function recordBaseline(state,month){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw Error('Choose a valid month.');
 const eligible=r=>r&&!r.deletedAt&&String(r.date||'').slice(0,7)===month&&(!r.currency||r.currency==='USD')&&!['draft','void','voided','cancelled','canceled','failed','refunded','rejected'].includes(String(r.status||'').toLowerCase());
 const invoices=(state.invoices||[]).filter(eligible).map(r=>({record:r,value:Math.max(0,(r.lines||[]).reduce((n,l)=>n+(Number(l.qty)||0)*(Number(l.price)||0),0)-(Number(r.discount)||0))}));
 const expenses=(state.expenses||[]).filter(eligible).map(r=>({record:r,value:Math.max(0,Number(r.amount)||0)}));
 return {base:{revenue:invoices.reduce((n,r)=>n+r.value,0),fixed:expenses.reduce((n,r)=>n+r.value,0),variableRate:0,cash:0,collectionRate:100},invoices,expenses};
}
