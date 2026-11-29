// Pure import and priority helpers. Imported records never overwrite existing contacts.
export function csvRows(text){
 if(text.length>500000)throw Error('Use a file under 500 KB.');
 const rows=[];let row=[],cell='',quoted=false;
 for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++}else if(quoted)quoted=false;else if(!cell)quoted=true;else throw Error('Review the CSV quotation marks.')}else if(!quoted&&(c===','||c==='\n'||c==='\r')){row.push(cell);cell='';if(c!==','){if(row.some(Boolean))rows.push(row);row=[];if(c==='\r'&&text[i+1]==='\n')i++}}else cell+=c;}
 if(quoted)throw Error('Review the CSV quotation marks.');row.push(cell);if(row.some(Boolean))rows.push(row);
 if(rows.length>201)throw Error('Import up to 200 contacts at a time.');return rows;
}
export function parseContacts(text){
 if(text.length>500000)throw Error('Use a file under 500 KB.');
 if(/^\s*BEGIN:VCARD/im.test(text)){
 const cards=text.replace(/\r?\n[ \t]/g,'').split(/BEGIN:VCARD/i).slice(1);if(cards.length>200)throw Error('Import up to 200 contacts at a time.');
 return cards.map(card=>{const values={};for(const line of card.split(/\r?\n/)){const colon=line.indexOf(':');if(colon<0)continue;const key=line.slice(0,colon).split(';')[0].toUpperCase(),v=line.slice(colon+1).replace(/\\n/gi,' ').replace(/\\([,;\\])/g,'$1');values[key]??=v}return {name:values.FN||(values.N||'').split(';').reverse().join(' ').trim(),email:values.EMAIL||'',phone:values.TEL||'',company:values.ORG?.replaceAll(';',' ')||'',address:values.ADR?.split(';').filter(Boolean).join(', ')||''}});
 }
 const rows=csvRows(text.replace(/^\uFEFF/,'')),heads=(rows.shift()||[]).map(s=>s.trim().toLowerCase().replace(/[_-]/g,' ').replace(/\s+/g,' '));
 const aliases={name:['name','full name','display name'],first:['first name','given name'],last:['last name','family name'],email:['email','email address','e mail 1 value'],phone:['phone','phone number','mobile','phone 1 value'],company:['company','company name','organization 1 name'],address:['address','street address','address 1 formatted']};
 const index=Object.fromEntries(Object.entries(aliases).map(([k,a])=>[k,heads.findIndex(h=>a.includes(h))]));if(index.name<0&&index.first<0&&index.last<0)throw Error('Include a Name column or First name and Last name columns.');
 return rows.map(r=>{const get=k=>(r[index[k]]||'').trim();return {name:get('name')||[get('first'),get('last')].filter(Boolean).join(' '),email:get('email'),phone:get('phone'),company:get('company'),address:get('address')}});
}
const emailKey=s=>String(s||'').trim().toLowerCase(),phoneKey=s=>String(s||'').replace(/\D/g,'');
export const importFields=['name','first','last','email','phone','company','address'];
export function contactColumns(text){
 const rows=csvRows(text.replace(/^\uFEFF/,''));if(rows.length<2)throw Error('Choose a CSV with a header and at least one contact.');
 const headers=rows.shift().map(s=>s.trim());if(headers.length>80)throw Error('Use a CSV with no more than 80 columns.');
 const aliases={name:['name','full name','display name','customer name','client name','nom','nombre'],first:['first name','given name','prénom','prenom'],last:['last name','family name','nom de famille'],email:['email','email address','e mail 1 value','courriel','correo'],phone:['phone','phone number','mobile','phone 1 value','téléphone','telephone','teléfono'],company:['company','company name','organization 1 name','entreprise','empresa'],address:['address','street address','address 1 formatted','adresse','dirección']};
 const normalized=headers.map(h=>h.toLowerCase().replace(/[_-]/g,' ').replace(/\s+/g,' '));
 return {headers,rows,mapping:Object.fromEntries(importFields.map(k=>[k,normalized.findIndex(h=>aliases[k].includes(h))]))};
}
export function mappedContacts(data,mapping){
 if(!data||data.rows.length>200)throw Error('Import up to 200 contacts at a time.');
 const indexes=importFields.map(k=>Number(mapping[k]??-1));
 if(indexes.some(n=>!Number.isInteger(n)||n< -1||n>=data.headers.length))throw Error('Review the column mapping.');
 const selected=indexes.filter(n=>n>=0);if(new Set(selected).size!==selected.length)throw Error('Choose each source column only once.');
 if(Number(mapping.name??-1)<0&&Number(mapping.first??-1)<0&&Number(mapping.last??-1)<0)throw Error('Map a name column before continuing.');
 return data.rows.map(row=>{const get=k=>String(row[Number(mapping[k]??-1)]||'').trim();return {name:get('name')||[get('first'),get('last')].filter(Boolean).join(' '),email:get('email'),phone:get('phone'),company:get('company'),address:get('address')};});
}
export function reviewContacts(incoming,existing){
 const emails=new Set(existing.filter(c=>!c.deletedAt).map(c=>emailKey(c.email)).filter(Boolean)),phones=new Set(existing.filter(c=>!c.deletedAt).map(c=>phoneKey(c.phone)).filter(Boolean));
 return incoming.map(c=>{const record=Object.fromEntries(['name','email','phone','company','address'].map(k=>[k,String(c[k]||'').trim()])),email=emailKey(record.email),phone=phoneKey(record.phone);let issue='';
 if(!record.name||Object.values(record).some(v=>v.length>500))issue='Missing name or field too long';else if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))issue='Invalid email';else if((email&&emails.has(email))||(phone&&phones.has(phone)))issue='Duplicate contact';
 if(!issue){if(email)emails.add(email);if(phone)phones.add(phone)}return {record,issue};});
}
export function quietContacts(ws,now=new Date(),days=30){
 const cutoff=now.getTime()-days*86400000;
 return (ws.contacts||[]).filter(c=>!c.deletedAt&&c.status==='Customer').flatMap(c=>{
 const dates=[c.createdAt,...['activities','messages'].flatMap(k=>(ws[k]||[]).filter(r=>!r.deletedAt&&(r.contact===c.id||r.context?.recipient?.contactId===c.id)&&(k!=='messages'||['Sent','Delivered'].includes(r.status))).map(r=>r.sentAt||r.createdAt||r.date))].filter(d=>/^\d{4}-\d{2}-\d{2}/.test(d||'')).map(Date.parse).filter(Number.isFinite);
 const last=dates.length?Math.max(...dates):null;return last!==null&&last<cutoff?[{contact:c,last:new Date(last).toISOString().slice(0,10)}]:[];
 });
}
