const sba='https://www.sba.gov/business-guide/launch-your-business/apply-licenses-permits';
const irs='https://www.irs.gov/businesses/small-businesses-self-employed/tax-calendar';
export const categories=['Professional license','Business permit','Business filing','Tax deadline','Insurance & bond','Training & certification','Inspection','Contract & subscription','Business event','Custom'];
const groups=[
 ['Professional license','Physician / medical|Registered nurse / LPN / APRN|Dentist / dental hygienist|Pharmacist / pharmacy technician|Mental health counselor / therapist|Social worker|Psychologist|Physical / occupational therapist|Veterinarian|Optometrist / optician|Chiropractor|EMT / paramedic|Other healthcare license|Attorney / bar membership|CPA / public accountant|Enrolled agent|Real estate agent / broker|Real estate appraiser|Community association manager|Insurance agent / adjuster|Mortgage loan originator / broker|Securities / investment professional|General / building contractor|Electrician|Plumber|HVAC / mechanical contractor|Engineer|Architect|Land surveyor|Cosmetologist / barber / nail technician|Massage therapist|Teacher / educator|Childcare professional|Commercial driver / CDL|Pilot / aviation credential|Security guard / private investigator|Notary public|Funeral director / embalmer|Pest control / pesticide applicator|Environmental / geology professional|Interpreter / professional certification|Other professional license'],
 ['Business permit','Local business tax receipt / business license|Occupational permit|Food service / restaurant permit|Retail food / grocery permit|Alcohol / tobacco permit|Sales tax registration|Home occupation / zoning permit|Sign permit|Construction / building permit|Childcare facility license|Healthcare facility license|Transportation / motor carrier permit|Environmental permit|Other business permit'],
 ['Insurance & bond','General liability insurance|Professional liability insurance|Workers’ compensation policy|Commercial auto insurance|Property / cyber insurance|Surety / license bond'],
 ['Training & certification','Continuing education deadline|CPR / first aid certification|Food safety / food handler certification|OSHA / safety training|Employee credential review'],
 ['Inspection','Fire / safety inspection|Health inspection|Equipment / vehicle inspection|Occupancy inspection'],
 ['Contract & subscription','Lease renewal|Service contract renewal|Domain name renewal|Software subscription renewal'],
 ['Business event','Annual meeting|Payroll deadline|Employee review|Grant application / reporting deadline|Business registration review|Registered agent review|Document retention review']
];
export const templates=groups.flatMap(([category,labels],g)=>labels.split('|').map((name,i)=>({id:`preset-${g}-${i}`,name,category,jurisdiction:'',agency:'',recurrence:'None',source:sba,hint:'Requirements and renewal periods vary. Enter the deadline shown by the issuing authority.'})));
templates.unshift({id:'sunbiz',name:'Florida Sunbiz annual report',category:'Business filing',jurisdiction:'FL',agency:'Florida Division of Corporations (Sunbiz)',recurrence:'Annual',source:'https://dos.fl.gov/sunbiz/manage-business/efile/annual-report/',hint:'Florida corporations, LLCs and covered partnerships generally file annual reports January 1–May 1. Confirm the applicable year, entity requirement and official deadline. This is not an income tax return.'});
for(const [id,name,hint,recurrence] of [
 ['1065','Partnership return — Form 1065','Generally the 15th day of the third month after the tax year ends.','Annual'],
 ['1120s','S corporation return — Form 1120-S','Generally the 15th day of the third month after the tax year ends.','Annual'],
 ['1120','Corporation return — Form 1120','Generally the 15th day of the fourth month after the tax year ends; exceptions apply.','Annual'],
 ['1040','Sole proprietor / individual return — Form 1040 & Schedule C','Confirm the individual return deadline and any extension with your tax professional.','Annual'],
 ['990','Exempt organization return — Form 990 series','Confirm the return type, tax year and applicable deadline.','Annual'],
 ['estimated','Estimated income tax installment','Installment deadlines are not always spaced three months apart. Enter each confirmed installment date.','Custom'],
 ['941','Payroll tax return — Form 941','Quarterly returns and payroll deposits have different schedules.','Quarterly'],
 ['940','Federal unemployment return — Form 940','Confirm the annual filing date and any separate deposit deadlines.','Annual'],
 ['w2','W-2 / 1099 information reporting','Confirm the form, recipient delivery date and filing method.','Annual'],
 ['sales','State / local sales and use tax','Choose the state or locality and the filing frequency assigned to this business.','Custom'],
 ['extension','Tax filing extension / extended return deadline','A filing extension generally does not extend the time to pay. Confirm both dates.','Custom']
])templates.push({id:'tax-'+id,name,category:'Tax deadline',jurisdiction:id==='sales'?'':'Federal',agency:id==='sales'?'':'Internal Revenue Service',recurrence,source:irs,hint:hint+' Weekends, holidays and relief can change deadlines. LLC filing depends on tax classification.'});
templates.push({id:'custom',name:'Other license, filing or business event — type your own',category:'Custom',jurisdiction:'',agency:'',recurrence:'None',source:'',hint:'Add any requirement that is not listed, including a state, county, city or professional board requirement.'});
export const jurisdictions=[['','Choose jurisdiction'],['Federal','Federal / nationwide'],...('AL Alabama|AK Alaska|AZ Arizona|AR Arkansas|CA California|CO Colorado|CT Connecticut|DE Delaware|DC District of Columbia|FL Florida|GA Georgia|HI Hawaii|ID Idaho|IL Illinois|IN Indiana|IA Iowa|KS Kansas|KY Kentucky|LA Louisiana|ME Maine|MD Maryland|MA Massachusetts|MI Michigan|MN Minnesota|MS Mississippi|MO Missouri|MT Montana|NE Nebraska|NV Nevada|NH New Hampshire|NJ New Jersey|NM New Mexico|NY New York|NC North Carolina|ND North Dakota|OH Ohio|OK Oklahoma|OR Oregon|PA Pennsylvania|RI Rhode Island|SC South Carolina|SD South Dakota|TN Tennessee|TX Texas|UT Utah|VT Vermont|VA Virginia|WA Washington|WV West Virginia|WI Wisconsin|WY Wyoming|AS American Samoa|GU Guam|MP Northern Mariana Islands|PR Puerto Rico|VI US Virgin Islands').split('|').map(x=>[x.slice(0,2),x.slice(3)]),['Local','County / city / local'],['Other','Other / multiple jurisdictions']];
export const recurrences=['None','Monthly','Quarterly','Annual','Every 2 years','Every 3 years','Custom'];
export function todayLocal(now=new Date()){return [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-')}
export function validDate(v){return typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&v>='1900-01-01'&&v<='2200-12-31'&&Number.isFinite(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v}
export function daysUntil(date,today=todayLocal()){if(!validDate(date)||!validDate(today))return null;return Math.round((Date.parse(date+'T12:00:00Z')-Date.parse(today+'T12:00:00Z'))/86400000)}
export function status(record,today=todayLocal()){if(record.deletedAt)return 'Deleted';if(record.status==='Completed')return 'Completed';const days=daysUntil(record.dueDate,today);if(days===null)return 'Date needed';return days<0?'Overdue':days===0?'Due today':days<=Math.max(0,...record.reminders)?'Due soon':'Upcoming'}
export function activeRecords(records=[]){return records.filter(r=>!r.deletedAt)}
export function alerts(records=[],today=todayLocal()){return activeRecords(records).filter(r=>['Overdue','Due today','Due soon'].includes(status(r,today))).sort((a,b)=>a.dueDate.localeCompare(b.dueDate))}
export function validateRecord(r){
 if(!r||typeof r!=='object'||Array.isArray(r))return false;
 const text=(key,max,required=false)=>typeof r[key]==='string'&&r[key].length<=max&&(!required||r[key].trim().length>0);
 return text('id',150,true)&&text('name',200,true)&&text('party',200,true)&&text('agency',200)&&text('reference',200)&&text('notes',4000)&&text('locality',200)&&text('source',1000)&&(!r.source||/^https:\/\/[^\s]+$/i.test(r.source))&&categories.includes(r.category)&&jurisdictions.some(([key])=>key&&key===r.jurisdiction)&&recurrences.includes(r.recurrence)&&['Open','Completed'].includes(r.status)&&validDate(r.dueDate)&&Array.isArray(r.reminders)&&r.reminders.length<=8&&r.reminders.every(d=>Number.isInteger(d)&&d>=0&&d<=365)&&Array.isArray(r.history)&&r.history.length<=200&&r.history.every(h=>h&&validDate(h.dueDate)&&validDate(h.completedOn)&&typeof h.note==='string'&&h.note.length<=1000)&&(!r.deletedAt||validDate(r.deletedAt));
}
export function completeRecord(record,{completedOn=todayLocal(),nextDate='',note=''}={}){
 if(!validateRecord(record)||record.deletedAt||record.status!=='Open')throw Error('This record is not open for completion.');
 if(!validDate(completedOn)||note.length>1000)throw Error('Enter a valid completion date and a note under 1,000 characters.');
 if(record.history.length>=200)throw Error('History is full. Keep this record and create a new renewal record.');
 if(nextDate&&(!validDate(nextDate)||nextDate<=record.dueDate||nextDate<=completedOn))throw Error('The next deadline must be after this deadline and the completion date.');
 return {...record,dueDate:nextDate||record.dueDate,status:nextDate?'Open':'Completed',history:[...record.history,{dueDate:record.dueDate,completedOn,note}]};
}
const ical=v=>String(v).replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
function fold(line){let out='',count=0;for(const c of line){const n=new TextEncoder().encode(c).length;if(count+n>74){out+='\r\n ';count=1}out+=c;count+=n}return out}
export function calendarFile(records,now=new Date()){
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//NovaTek//Business deadlines//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH'];
 for(const r of records.filter(r=>validateRecord(r)&&!r.deletedAt&&r.status==='Open')){
  lines.push('BEGIN:VEVENT','UID:'+ical(r.id)+'@novatek-deadlines','DTSTAMP:'+now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,''),'DTSTART;VALUE=DATE:'+r.dueDate.replace(/-/g,''),'SUMMARY:'+ical(r.name+' — '+r.party),'DESCRIPTION:'+ical('Confirm filing requirements with the issuing authority. '+r.agency+(r.reference?' | Reference: '+r.reference:'')+(r.source?' | '+r.source:'')));
  for(const d of [...new Set(r.reminders)])lines.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+ical(r.name+' is due '+r.dueDate),'TRIGGER:-P'+d+'D','END:VALARM');
  lines.push('END:VEVENT');
 }
 return [...lines,'END:VCALENDAR'].map(fold).join('\r\n')+'\r\n';
}
