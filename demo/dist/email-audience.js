// Shared by recipient review and server-side queue validation.
export function emailExclusion(contact){
 if(!contact||contact.deletedAt||contact.launchExcluded)return 'Unavailable contact';
 if(contact.optOut||contact.unsubscribed||contact.doNotContact||contact.marketingOptOut)return 'Recorded opt-out';
 const email=String(contact.email||'').trim().toLowerCase();
 if(!email)return 'Missing email';
 if(email.length>254||! /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i.test(email)||email.split('@')[0].length>64||email.startsWith('.')||email.includes('..')||email.includes('.@'))return 'Invalid email';
 const [local,domain]=email.split('@');
 if(contact.isFax===true||String(contact.contactType||'').toLowerCase()==='fax'||/(?:^|\.)(?:myfax|efaxsend|efax|faxaway|fax2mail|metrofax|nextivafax)\./i.test(domain)||(/\d{7}/.test(local)&&/fax/i.test(domain)))return 'Fax address';
 return '';
}
export function reviewEmailAudience(contacts){
 const recipients=[],excluded=[],seen=new Set();
 // An opt-out on a duplicate record excludes the address, regardless of record order.
 const blocked=new Set(contacts.filter(c=>c.optOut||c.unsubscribed||c.doNotContact||c.marketingOptOut).map(c=>String(c.email||'').trim().toLowerCase()));
 for(const c of contacts){
  const email=String(c.email||'').trim().toLowerCase();
  const reason=emailExclusion(c)||(blocked.has(email)?'Recorded opt-out':seen.has(email)?'Duplicate email':'');
  if(reason){excluded.push({contact:c.id,name:c.name||'',recipient:email,reason});continue}
  seen.add(email);recipients.push({contact:c.id,name:c.name||email,recipient:email});
 }
 return {recipients,excluded};
}
