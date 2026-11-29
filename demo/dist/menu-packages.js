import {terms as auditedOrganizationTerms,dictionary as organizationDictionary} from './organization-terminology.js';
export {organizationDictionary};
import {ownerAccess,publicIndustries,publicCategories} from './demo-offerings.js';
import {tradeFor} from './trade-model.js';
import {categoryPlan} from './category-packages.js';
// Navigation recommendations are not authorization. Existing server permissions still apply.
const shared=['Licenses & deadlines','Today','Dashboard','Business Guardian','CRM','Work','Money','Products & services','Quotes','Invoices','Payments','Expenses','Accounting','Reports','Email','Communications','AI assistant','Notifications','Post-sales','Customer journey','User Guide','Settings','More','Industry activity'];
const admin=['Team & roles','HR & People','Branches','Integrations','Billing','Service & recovery','Automations','Bank reconciliation','What-if analysis'];
const stock=['NovaTek POS','Inventory','Orders','Scan product','Vendors','Price Compare'];
const service=['Appointments','Client onboarding','Customer portal'];
const projects=['Projects','Pipeline',...service];
export const packages={
 'Retail':{tools:stock,focus:['Products & services','Inventory','Orders','Reports'],subjects:['Product inquiry','Special order','Pickup appointment','Return request']},
 'Wholesale':{tools:[...stock,'Pipeline'],focus:['Orders','Inventory','Vendors','Reports'],subjects:['Bulk order inquiry','Supplier quotation','Stock replenishment','Delivery coordination']},
 'Services':{tools:projects,focus:['Appointments','Projects','Client onboarding','Reports'],subjects:['Initial consultation','Service appointment','Progress review','Completion review']},
 'IT':{tools:[...projects,...stock],focus:['Projects','Client onboarding','Appointments','Reports'],subjects:['Support request','Technical consultation','Installation appointment','Maintenance review']},
 'Hospitality':{tools:[...service,...stock,'Projects'],focus:['Appointments','Orders','Inventory','Reports'],subjects:['Guest arrival','Guest service request','Event planning','Supply replenishment']},
 'Immigration services':{tools:[...projects,'Cases','Document checklist','Immigration forms'],focus:['Cases','Document checklist','Client onboarding','Appointments'],subjects:['Client intake','Document collection','Client review appointment','Application preparation update']},
 'Tax preparation':{tools:[...projects,'Tax returns','Document checklist'],focus:['Tax returns','Document checklist','Appointments','Reports'],subjects:['Tax intake','Tax document collection','Preparation appointment','Client review appointment']},
 'Health & life insurance':{tools:[...service,'Pipeline'],focus:['Pipeline','Appointments','Customer portal','Reports'],subjects:['General sales inquiry','Agent appointment','General product information','Customer service follow-up']},
 'Business startup services':{tools:[...projects,'Formation projects','Document checklist'],focus:['Formation projects','Document checklist','Client onboarding','Reports'],subjects:['Business intake','Formation document coordination','Business plan review','Startup checklist follow-up']},
 'Construction & trades':{tools:[...projects,...stock],focus:['Projects','Quotes','Vendors','Reports'],subjects:['Site visit','Estimate preparation','Work progress update','Completion review']},
 'Automotive':{tools:[...projects,...stock],focus:['Appointments','Projects','Inventory','Reports'],subjects:['Service booking','Inspection appointment','Repair estimate','Vehicle pickup']},
 'Education & training':{tools:[...projects,'Orders'],focus:['Appointments','Projects','Customer portal','Reports'],subjects:['Enrollment inquiry','Class booking','Training session','Progress review']},
 'Logistics & transportation':{tools:[...projects,...stock],focus:['Orders','Projects','Branches','Reports'],subjects:['Shipment request','Pickup coordination','Delivery appointment','Warehouse transfer']},
 'Agriculture & gardening':{tools:[...projects,...stock],focus:['Projects','Appointments','Inventory','Reports'],subjects:['Site assessment','Grounds maintenance','Seasonal planting','Supply delivery']},
 'Beauty & personal care':{tools:[...service,...stock],focus:['Appointments','Products & services','Inventory','Reports'],subjects:['Hair consultation','Haircut','Hair wash and styling','Hair coloring appointment','Manicure appointment','Pedicure appointment','Rebooking follow-up']},
 'Media & content production':{tools:projects,focus:['Projects','Appointments','Client onboarding','Reports'],subjects:['Creative briefing','Production session','Draft review','Final delivery']},
 'Real estate & property services':{tools:[...projects,'Vendors'],focus:['Pipeline','Appointments','Projects','Reports'],subjects:['Property inquiry','Property viewing','Listing preparation','Maintenance coordination']},
 'Events & entertainment':{tools:[...projects,...stock],focus:['Projects','Appointments','Quotes','Reports'],subjects:['Event inquiry','Planning meeting','Venue visit','Event delivery']},
 'Food & beverage':{tools:[...stock,'Appointments','Projects'],focus:['Orders','Inventory','Vendors','Reports'],subjects:['Catering inquiry','Reservation request','Supply order','Order pickup']},
 'Pet services & supplies':{tools:[...service,...stock],focus:['Appointments','Products & services','Inventory','Reports'],subjects:['Grooming appointment','Boarding inquiry','Supply order','Rebooking follow-up']},
 'Fitness & recreation':{tools:[...service,'Projects','Inventory','Orders'],focus:['Appointments','Customer portal','Products & services','Reports'],subjects:['Class booking','Training appointment','Membership inquiry','Renewal follow-up']},
 'Nonprofit & community organizations':{tools:[...projects,'Vendors'],focus:['Projects','Appointments','Reports','Team & roles'],subjects:['Community inquiry','Program registration','Outreach planning','Supporter follow-up']},
 'Manufacturing & fabrication':{tools:[...projects,...stock],focus:['Orders','Projects','Inventory','Reports'],subjects:['Production inquiry','Material request','Production review','Dispatch coordination']},
 'Travel & tourism':{tools:[...projects,'Orders','Vendors'],focus:['Appointments','Orders','Client onboarding','Reports'],subjects:['Travel inquiry','Itinerary review','Booking coordination','Departure follow-up']},
 'Healthcare':{tools:[...service,'Projects','Vendors'],focus:['Appointments','Projects','Products & services','Reports'],subjects:['Business inquiry','Administrative appointment','Supplier coordination','Staffing inquiry']},
 'Churches & faith organizations':{tools:[...projects,'Vendors'],focus:['Appointments','Projects','Reports','Team & roles'],subjects:['Community welcome','Gathering planning','Ministry coordination','Volunteer orientation']},
 'Other / custom':{tools:projects,focus:['Products & services','Appointments','Projects','Reports'],subjects:['Initial consultation','Service appointment','Client follow-up']}
};
packages['Multi-Services Company']={tools:[...new Set(Object.values(packages).flatMap(p=>p.tools))],focus:['CRM','Products & services','Projects','Reports'],subjects:[...new Set(Object.values(packages).flatMap(p=>p.subjects))]};
export const reportChoices=['Client statement','Sales by customer','Profit & loss','Balance sheet','Cash flow','Equity','AR aging','AP aging','Budget vs. actual','KPI & sales','Sales forecast','13-week cash forecast'];
export function selectedIndustries(industry,profile={}){if(industry==='Multi-Services Company')return Object.keys(packages);return [...new Set([industry,...(typeof window!=='undefined'&&!ownerAccess(window.nvAccount)?[]:Array.isArray(profile.additionalIndustries)?profile.additionalIndustries:[])])].filter(x=>Object.hasOwn(packages,x))}
export function resolvePackage(industry,profile={},role='Owner'){
 const selected=selectedIndustries(industry,profile),base=packages[industry]||packages['Other / custom'],category=categoryPlan(industry,profile.category),trade=tradeFor(industry,profile.category),primary={...base,focus:category?.focus||base.focus,subjects:trade?.services||base.subjects};
 let routes=[...new Set([...shared,...selected.flatMap(n=>packages[n].tools),...admin])];
 if(profile.category==='Medical equipment & supplies'&&industry==='Healthcare')routes=[...new Set([...routes,...stock])];
 if(industry==='Beauty & personal care'&&profile.category==='Beauty supplies')routes=routes.filter(n=>!['Appointments','Client onboarding','Customer portal'].includes(n));
 if(category)routes=[...new Set([...routes,...category.steps.map(x=>x[1]),...category.focus])];
 if(category?.mode==='stock')routes=[...new Set([...routes,...stock])];
 if(category?.mode==='stock'&&selected.length===1)routes=routes.filter(n=>!['Projects','Appointments','Client onboarding','Customer portal'].includes(n));
 if(category?.mode==='service'&&selected.length===1)routes=routes.filter(n=>!['Inventory','Scan product','Orders'].includes(n));
 if(trade)routes=[...new Set([...routes,'Projects','Appointments','Inventory','Vendors'])];
 if(role==='Staff')routes=routes.filter(n=>!['Billing','Integrations','Service & recovery','Team & roles','HR & People','Accounting','Reports','Bank reconciliation','What-if analysis','Automations'].includes(n));
 if(role==='Viewer')routes=routes.filter(n=>!['Billing','Integrations','Service & recovery','Team & roles','Automations','Scan product'].includes(n));
 const church=industry==='Churches & faith organizations'||industry==='Nonprofit & community organizations'&&profile.category==='Churches';
 const labels=church?{CRM:'Members & community',Appointments:'Events & gatherings',Projects:'Ministries & volunteer projects','Products & services':'Programs & resources','Team & roles':'Staff & volunteers'}:industry==='Beauty & personal care'?{CRM:'Salon clients',Appointments:'Salon appointments','Products & services':'Services & beauty products',Inventory:'Salon stock & supplies','Post-sales':'Client follow-up'}:{};
 if(category)Object.assign(labels,category.labels);if(trade)Object.assign(labels,{Projects:trade.title,Appointments:trade.schedule,'Products & services':trade.catalog,Inventory:trade.stock,Quotes:'Estimates','Industry activity':'Job performance'});
 return {selected,routes,labels,category,focus:primary.focus.filter(n=>routes.includes(n)),subjects:primary.subjects,reports:[...reportChoices,...(routes.includes('Inventory')?['Inventory valuation']:[])],restricted:['Healthcare','Health & life insurance'].some(n=>selected.includes(n))};
}
export function visibleRoute(route,config){return config.routes.includes(route==='Clients'?'CRM':route)}
export const groups=[['Client relationships',['CRM','Pipeline','Email','Post-sales','Customer journey','Customer portal']],['Daily operations',['Licenses & deadlines','Appointments','Projects','Cases','Tax returns','Formation projects','Document checklist','Client onboarding','Immigration forms']],['Products & supplies',['NovaTek POS','Products & services','Inventory','Orders','Scan product','Vendors','Price Compare']],['Accounting & Finance',['Money','Quotes','Invoices','Payments','Expenses','Accounting','Bank reconciliation','Reports','What-if analysis']],['Team & business',['Communications','HR & People','Team & roles','Branches','Automations','AI assistant','Notifications','Integrations','Billing','Service & recovery','User Guide']]];
export function activitySummary(s){const valid=r=>!r.deletedAt&&!r.launchExcluded;const invoices=(s.invoices||[]).filter(valid).filter(r=>!['draft','void','voided','cancelled','canceled'].includes(String(r.status).toLowerCase())),sales=new Map();for(const d of invoices)for(const l of d.lines||[]){const p=(s.products||[]).find(p=>p.id===l.product);if(s.industry!=='Multi-Services Company'&&p?.industry!==s.industry)continue;const label=l.name||p?.name||'Unassigned';sales.set(label,(sales.get(label)||0)+Math.round(Number(l.qty||0)*Number(l.price||0)*100))}return {sales:[...sales].sort((a,b)=>b[1]-a[1]),appointments:(s.tasks||[]).filter(valid).filter(r=>r.kind==='appointment'&&(s.industry==='Multi-Services Company'||!r.industry||r.industry===s.industry)),products:(s.products||[]).filter(valid).filter(p=>s.industry==='Multi-Services Company'||p.industry===s.industry)}}

export function bookingConflict(tasks,staffId,date,duration){const start=Date.parse(date),end=start+duration*60000;return !!staffId&&(tasks||[]).some(r=>!r.deletedAt&&!r.done&&r.status!=='Cancelled'&&r.kind==='appointment'&&r.staffId===staffId&&Date.parse(r.date)<end&&Date.parse(r.date)+(r.duration||30)*60000>start)}

// Display-only terminology: route IDs, saved stages and accounting models stay stable.
export const organizationTerms={
  "Sales by customer": "Revenue by member / supporter",
  "Client statement": "Member / supporter statement",
  "Profit & loss": "Income & expenses",
  "Sales pipeline": "Outreach & funding pipeline",
  "CRM": "Community & supporters",
  "Pipeline": "Outreach & funding",
  "Products & services": "Programs & resources",
  "Projects": "Programs & activities",
  "Appointments": "Events & meetings",
  "Team & roles": "Staff & volunteers",
  "Quotes": "Proposals & estimates",
  "Invoices": "Billing & payment requests",
  "Payments": "Funds received",
  "Post-sales": "Community follow-up",
  "Client follow-up": "Community follow-up",
  "Client onboarding": "Participant onboarding",
  "Customer portal": "Member & supporter portal",
  "Customer journey": "Community engagement journey",
  "Client relationships": "Community relationships",
  "Products & supplies": "Resources & supplies",
  "Team & business": "Team & organization",
  "Reports for your business": "Reports for your organization",
  "Business overview": "Organization overview",
  "Business profile": "Organization profile",
  "Company name": "Organization name",
  "Business name": "Organization name",
  "Customer": "Member / supporter",
  "Client": "Member / supporter",
  "Customers": "Members & supporters",
  "Clients": "Members & supporters",
  "Leads": "Potential supporters",
  "Lead": "Potential supporter",
  "New lead": "New connection",
  "Qualified": "Interest confirmed",
  "Proposal": "Proposal shared",
  "Negotiation": "In discussion",
  "Won": "Confirmed",
  "Lost": "Not proceeding",
  "New deal": "New funding opportunity",
  "Deal name": "Opportunity name",
  "Deal value": "Expected funding",
  "Pipeline value": "Potential funding",
  "Won deals": "Confirmed opportunities",
  "Weighted forecast": "Weighted funding forecast",
  "Sales forecast": "Funding forecast",
  "KPI & sales": "Funding & activity indicators",
  "New quote": "New proposal / estimate",
  "New invoice": "New payment request",
  "New project": "New program / activity",
  "New appointment": "New event / meeting",
  "New client engagement": "New participant engagement",
  "New product / service": "New program / resource",
  "New customer": "New member / supporter",
  "Add customer": "Add member / supporter",
  "Select a customer": "Select a member / supporter",
  "All customers": "All members & supporters",
  "Active customers": "Active members & supporters",
  "Sales revenue": "Recorded revenue",
  "Net profit": "Surplus / deficit",
  "Gross profit": "Revenue after direct costs",
  "Profitability at a glance": "Income & expenses at a glance",
  "Sales by product or service": "Revenue by program / resource",
  "Sales before tax": "Revenue before tax",
  "Customer receipts": "Member / supporter payments",
  "Customer credit": "Member / supporter credit",
  "Outstanding customer balances": "Outstanding member / supporter balances",
  "Across your sales pipeline": "Across outreach & funding stages",
  "Ready for post-sales handoff": "Ready for program coordination",
  "Drag a deal between stages, or use its stage dropdown.": "Move an opportunity between stages, or choose its stage from the list.",
  "Select a customer to prepare a statement.": "Select a member or supporter to prepare a statement.",
  "Revenue, costs, and profitability": "Revenue, costs, and surplus / deficit",
  "Revenue, costs, and net profit": "Revenue, costs, and surplus / deficit"
};
export function isOrganization(industry){return ['Churches & faith organizations','Nonprofit & community organizations'].includes(industry)}
export function organizationTerm(text,industry){if(!isOrganization(industry))return text;return organizationTerms[text]||auditedOrganizationTerms[text]||text}
export const organizationFundingTypes=['Offerings','Tithes','Donations','Grants','Program fees','Membership dues','Fundraising proceeds','Investment income','Other income'];
export const organizationFunds=['General fund','Building fund','Community assistance fund','Missions fund','Education fund','Investment funds','Other designation'];
export function fundingClassification(category,fund){return {fundingCategory:organizationFundingTypes.includes(category)?category:'',fundDesignation:organizationFunds.includes(fund)?fund:''}}
