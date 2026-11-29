import {ownerAccess,publicIndustries,publicCategories} from './demo-offerings.js';
export const categories={
  "Tax preparation": [
    "Individual returns",
    "Individual schedules",
    "Credits, deductions & investments",
    "Business & nonprofit returns",
    "Payroll & information returns",
    "Authorizations & taxpayer support",
    "Additional services",
    "Records & preparation support",
    "Bookkeeping & reporting support"
  ],
  "Immigration services": [
    "Immigration forms",
    "Family & permanent residency",
    "Employment & travel",
    "Humanitarian & special status",
    "Citizenship & naturalization",
    "Records & case support",
    "State Department visa forms",
    "Additional services",
    "Administrative document support",
    "Coordination & follow-up"
  ],
  "Health & life insurance": [
    "Products & services",
    "Agency sales administration"
  ],
  "Business startup services": [
    "Products & services",
    "Planning & operations",
    "Brand & marketing",
    "Business administration"
  ],
  "Retail": [
    "Products & services",
    "Clothing & accessories",
    "Home & kitchen",
    "Personal care & household",
    "Electronics & stationery",
    "Customer services"
  ],
  "Services": [
    "Products & services",
    "Administrative & document support",
    "Creative & marketing",
    "Property & practical services",
    "Training & events"
  ],
  "IT": [
    "Products & services",
    "Websites & online stores",
    "Automation & AI",
    "Security & continuity",
    "Hardware"
  ],
  "Hospitality": [
    "Products & services",
    "Accommodation & guest services",
    "Dining & events",
    "Guest products"
  ],
  "Wholesale": [
    "Products & services",
    "Food service & packaging",
    "Business supplies",
    "Distribution services"
  ],
  "Construction & trades": [
    "Planning & coordination",
    "Installation & maintenance",
    "Building supplies"
  ],
  "Automotive": [
    "Vehicle services",
    "Detailing",
    "Parts & accessories"
  ],
  "Education & training": [
    "Learning services",
    "Learning materials"
  ],
  "Logistics & transportation": [
    "Transportation",
    "Warehousing & fulfillment"
  ],
  "Agriculture & gardening": [
    "Growing & grounds services",
    "Garden supplies"
  ],
  "Beauty & personal care": [
    "Salon & grooming",
    "Beauty supplies"
  ],
  "Media & content production": [
    "Video & audio",
    "Publishing & creative assets"
  ],
  "Real estate & property services": [
    "Property administration",
    "Property presentation"
  ],
  "Events & entertainment": [
    "Event planning",
    "Rental & production"
  ],
  "Food & beverage": [
    "Prepared food",
    "Packaged products"
  ],
  "Pet services & supplies": [
    "Pet services",
    "Pet supplies"
  ],
  "Fitness & recreation": [
    "Classes & coaching",
    "Equipment"
  ],
  "Nonprofit & community organizations": [
    "Program administration"
  ],
  "Manufacturing & fabrication": [
    "Production support",
    "Workshop supplies"
  ],
  "Travel & tourism": [
    "Travel coordination",
    "Travel products"
  ],
  "Other / custom": []
};
export const presets={
  "Retail": [
    "Products & services",
    "Scan product",
    "Inventory",
    "Orders",
    "Post-sales"
  ],
  "Services": [
    "Products & services",
    "Appointments",
    "Projects",
    "Post-sales"
  ],
  "IT": [
    "Projects",
    "Products & services",
    "Post-sales",
    "Inventory"
  ],
  "Hospitality": [
    "Appointments",
    "Products & services",
    "Inventory",
    "Orders",
    "Post-sales"
  ],
  "Wholesale": [
    "Inventory",
    "Products & services",
    "Scan product",
    "Orders",
    "Post-sales"
  ],
  "Immigration services": [
    "Cases",
    "Document checklist",
    "Appointments",
    "Products & services",
    "Post-sales"
  ],
  "Tax preparation": [
    "Tax returns",
    "Document checklist",
    "Appointments",
    "Products & services"
  ],
  "Health & life insurance": [
    "Products & services",
    "Post-sales"
  ],
  "Business startup services": [
    "Formation projects",
    "Document checklist",
    "Appointments",
    "Products & services",
    "Post-sales"
  ],
  "Construction & trades": [
    "Products & services",
    "Appointments",
    "Projects",
    "Post-sales"
  ],
  "Automotive": [
    "Products & services",
    "Appointments",
    "Projects",
    "Post-sales"
  ],
  "Education & training": [
    "Products & services",
    "Appointments",
    "Projects",
    "Post-sales"
  ],
  "Logistics & transportation": [
    "Products & services",
    "Appointments",
    "Projects",
    "Post-sales"
  ],
  "Agriculture & gardening": [
    "Products & services",
    "Appointments",
    "Projects",
    "Post-sales"
  ],
  "Beauty & personal care": [
    "Products & services",
    "Appointments",
    "Projects",
    "Post-sales"
  ],
  "Media & content production": [
    "Products & services",
    "Appointments",
    "Projects",
    "Post-sales"
  ],
  "Real estate & property services": [
    "Products & services",
    "Appointments",
    "Projects",
    "Post-sales"
  ],
  "Events & entertainment": [
    "Products & services",
    "Appointments",
    "Projects",
    "Post-sales"
  ],
  "Food & beverage": [
    "Products & services",
    "Appointments",
    "Projects",
    "Post-sales"
  ],
  "Pet services & supplies": [
    "Products & services",
    "Appointments",
    "Projects",
    "Post-sales"
  ],
  "Fitness & recreation": [
    "Products & services",
    "Appointments",
    "Projects",
    "Post-sales"
  ],
  "Nonprofit & community organizations": [
    "Products & services",
    "Appointments",
    "Projects",
    "Post-sales"
  ],
  "Manufacturing & fabrication": [
    "Products & services",
    "Appointments",
    "Projects",
    "Post-sales"
  ],
  "Travel & tourism": [
    "Products & services",
    "Appointments",
    "Projects",
    "Post-sales"
  ],
  "Other / custom": [
    "Products & services",
    "Appointments",
    "Projects",
    "Post-sales"
  ]
};
categories['Construction & trades'].unshift('Independent construction worker','Electrician');
categories['Agriculture & gardening'].unshift('Lawn care & grass cutting');
categories['Automotive'].unshift('Independent mechanic');
categories['Other / custom']=['Custom business'];
categories['Beauty & personal care']=['Hair salon','Barbershop','Nail salon','Makeup studio','Nonmedical beauty studio','Salon & grooming','Beauty supplies'];
categories['Healthcare']=['Independent healthcare professionals','Clinics & professional practices','Dental practices','Therapy & rehabilitation practices','Home care business administration','Healthcare staffing & recruitment','Healthcare education & consulting','Medical equipment & supplies'];
presets['Healthcare']=['Products & services','Projects','Appointments','Post-sales'];
categories['Churches & faith organizations']=['Churches','Ministries','Faith-based community organizations','Religious education','Community outreach'];
categories['Nonprofit & community organizations'].push('Churches');
presets['Churches & faith organizations']=['Products & services','Appointments','Projects','Post-sales'];
categories['Multi-Services Company']=['Multi-Services Company'];
presets['Multi-Services Company']=[...new Set(Object.values(presets).flat())];
export const industries=Object.keys(presets).sort((a,b)=>a==='Other / custom'?1:b==='Other / custom'?-1:0);
export const allCategoryAccess=()=>typeof window==='undefined'||ownerAccess(window.nvAccount);
export const industryChoices=current=>allCategoryAccess()?[...industries,...(current&&!industries.includes(current)?[current]:[])]:publicIndustries();
export const categoryChoices=industry=>allCategoryAccess()?(categories[industry]||[]):publicCategories(industry);
const html=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tr=s=>globalThis.window?.nvTranslate?window.nvTranslate(s,document.documentElement.lang||'en'):s;
export function categoryFields(industry,value='') {const options=categoryChoices(industry),custom=allCategoryAccess()&&!!value&&!options.includes(value);return `<div data-business-category class="field full"><label>${html(tr('Business category'))}<select data-category-choice><option value="">${html(tr('Choose business category'))}</option>${options.map(n=>`<option value="${html(n)}" ${n===value?'selected':''}>${html(tr(n))}</option>`).join('')}${allCategoryAccess()?`<option value="__custom" ${custom?'selected':''}>${html(tr('Other / custom'))}</option>`:''}</select></label><label data-category-custom ${custom?'':'hidden'}>${html(tr('Custom category / specialty'))}<input name="category" type="${custom?'text':'hidden'}" maxlength="200" value="${html(value)}" ${custom?'required':''}></label></div>`}
if(typeof document!=='undefined')document.addEventListener('change',e=>{const picker=e.target;if(picker.matches('[data-category-choice]')){const box=picker.closest('[data-business-category]'),input=box.querySelector('[name=category]'),custom=picker.value==='__custom';box.querySelector('[data-category-custom]').hidden=!custom;input.type=custom?'text':'hidden';input.required=custom;input.value=custom?'':picker.value;if(custom)input.focus()}if(picker.matches('[name=industry],[name=productIndustry]')){const form=picker.closest('form'),box=form?.querySelector('[data-business-category]');if(box)box.outerHTML=categoryFields(picker.value,box.querySelector('[name=category]').value)}});
