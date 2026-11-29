export function stripeLink(value){try{const u=new URL(String(value).trim());return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&['buy.stripe.com','checkout.stripe.com','invoice.stripe.com'].includes(u.hostname)&&u.pathname!=='/'?u.href:null}catch{return null}}
export const paymentLabels={en:'You can pay securely using this link:',fr:'Vous pouvez payer en toute sécurité via ce lien :',ht:'Ou ka peye an sekirite avèk lyen sa a:',es:'Puede pagar de forma segura mediante este enlace:'};
export const subscriptionLabels={en:'Choose or manage your NovaTek subscription (sign in first):',fr:'Choisissez ou gérez votre abonnement NovaTek (connectez-vous d’abord) :',ht:'Chwazi oswa jere abònman NovaTek ou (konekte anvan) :',es:'Elija o gestione su suscripción a NovaTek (inicie sesión primero):'};
export function paymentMessage(body,{previous='',link='',language='en',subscription=false,signature=''}={}){
 let text=String(body||'');
 if(previous&&previous!==link){
  text=text.split(previous).join('');
  for(const label of [...Object.values(paymentLabels),...Object.values(subscriptionLabels)])text=text.replaceAll(label+'\n\n','').replaceAll(label+'\n','');
 }
 if(!link)return text.replace(/\n{3,}/g,'\n\n').trim();
 // Keep one occurrence, including when a sender already pasted the URL in custom text.
 const first=text.indexOf(link);
 if(first>=0)return text.slice(0,first+link.length)+text.slice(first+link.length).split(link).join('');
 if(signature&&text.endsWith(signature))text=text.slice(0,-signature.length).trimEnd();
 const labels=subscription?subscriptionLabels:paymentLabels;
 return [text.trim(),(labels[language]||labels.en)+'\n'+link,signature].filter(Boolean).join('\n\n');
}
export function collectableDocument(doc,remaining){return !!doc&&!doc.deletedAt&&!['paid','void','voided','cancelled','canceled','refunded'].includes(String(doc.status||'').toLowerCase())&&Number.isFinite(remaining)&&remaining>0}
