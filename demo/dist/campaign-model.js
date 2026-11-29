import {emailExclusion} from './email-audience.js';
export const channels=['Email','SMS','WhatsApp'];
export const personKey=p=>(p.kind||'contact')+':'+p.id;
export function phoneAddress(value){const p=String(value||'').trim().replace(/[\s().-]/g,'');return /^\+[1-9]\d{7,14}$/.test(p)?p:''}
export const addressFor=(p,channel)=>channel==='Email'?String(p.email||'').trim().toLowerCase():phoneAddress(p.phone);
export function preferenceReason(p,channel,purpose='service'){
 if(p.deletedAt||p.launchExcluded||p.kind==='employee'&&p.status==='Inactive')return 'Unavailable contact';
 if(p.optOut||p.unsubscribed||p.doNotContact||p.marketingOptOut)return 'Recorded opt-out';
 if(p.channelPreferences?.[channel]===false||p.preferences?.[channel]?.allowed===false)return 'Channel preference';
 const preferred=p.preferredChannel||p.preferredContactMethod;
 if(channels.includes(preferred)&&preferred!==channel)return 'Channel preference';
 if(purpose==='marketing'&&p.preferences?.[channel]?.marketing!==true)return 'Marketing consent not recorded';
 return channel==='Email'?emailExclusion(p):!phoneAddress(p.phone)?'Use a phone number with country code':'';
}
export function audienceReview(people,{channel='Email',purpose='service',audience='contacts',groupMembers=[],selected=[]}={}){
 const filter=p=>audience==='employees'?p.kind==='employee':audience==='customers'?p.kind!=='employee'&&!/lead|prospect/i.test(p.type||p.status||''):audience==='group'?groupMembers.includes(personKey(p)):audience==='selected'?selected.includes(personKey(p)):p.kind!=='employee';
 const candidates=people.filter(filter),seen=new Set(),excluded=[],recipients=[];
 const blocked=new Map();for(const p of people){const address=addressFor(p,channel),reason=preferenceReason(p,channel,purpose);if(address&&['Recorded opt-out','Channel preference'].includes(reason))blocked.set(address,reason)}
 for(const p of candidates){const recipient=addressFor(p,channel),reason=preferenceReason(p,channel,purpose)||blocked.get(recipient)||(seen.has(recipient)?'Duplicate recipient':'');if(reason){excluded.push({key:personKey(p),name:p.name||'',recipient,reason});continue}seen.add(recipient);recipients.push({...p,key:personKey(p),recipient})}
 return {recipients,excluded};
}
export function personalize(value,person,business){const values={name:person.name||'there',first_name:String(person.name||'').split(/\s+/)[0]||'there',business:business||'',email:person.email||''};return String(value||'').replace(/\{(name|first_name|business|email)\}/g,(_,key)=>values[key])}
export function smsSegments(value){const basic="@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà",extended='^{}\\[~]|€';let units=0;for(const c of value){if(basic.includes(c))units++;else if(extended.includes(c))units+=2;else return Math.ceil(value.length/(value.length<=70?70:67))}return Math.ceil(units/(units<=160?160:153))}
export function estimateCampaign(messages,channel,rate){const units=messages.reduce((n,m)=>n+(channel==='SMS'?smsSegments(m.body+'\nReply STOP to opt out.'):1),0),verified=rate?.verified===true&&Number.isSafeInteger(rate.unitMicros)&&rate.unitMicros>=0&&rate.currency==='USD';return {recipients:messages.length,units,verified,currency:'USD',estimatedMicros:verified?units*rate.unitMicros:null}}
