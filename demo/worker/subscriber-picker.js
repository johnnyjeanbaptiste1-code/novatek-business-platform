import {serviceTerminology} from '../dist/service-terminology.js';
import {billingCatalog} from './billing-environment.js';

const clean=v=>typeof v==='string'?v.trim().slice(0,500):'';
const parse=value=>{try{return JSON.parse(value||'{}')}catch{return {}}};
const exists=async(db,name)=>!!await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?").bind(name).first();
export function subscriberPlanChoices(env,userId){
 let catalog;try{catalog=billingCatalog(env)}catch{return []}
 return [...catalog.prices,...(catalog.privatePrices||[]).filter(p=>p.allowedUserId===userId)].map(p=>{
  const plan=p.lookupKey.split('_')[1],seats=({starter:1,growth:3,business:5,team:10})[plan];
  return {id:p.id,plan,name:plan[0].toUpperCase()+plan.slice(1),seats,amount:p.amount,currency:p.currency.toUpperCase(),interval:p.interval,private:!!p.allowedUserId,label:p.label||'',mode:catalog.mode};
 });
}
export async function subscriberPicker(env,url){
 const db=env.DB,id=url.searchParams.get('profile');
 if(!await exists(db,'novatek_profiles'))return id?{error:'Business profile not found.'}:{businesses:[],more:false,prices:subscriberPlanChoices(env,null)};
 if(!id){
  const search=(url.searchParams.get('search')||'').trim().slice(0,100).replace(/[\\%_]/g,'\\$&');
  const rows=(await db.prepare("SELECT user_id,data FROM novatek_profiles WHERE json_valid(data) AND (json_extract(data,'$.business') LIKE ? ESCAPE '\\' OR json_extract(data,'$.legalName') LIKE ? ESCAPE '\\' OR json_extract(data,'$.email') LIKE ? ESCAPE '\\') ORDER BY lower(json_extract(data,'$.business')),user_id LIMIT 101").bind('%'+search+'%','%'+search+'%','%'+search+'%').all()).results||[];
  return {businesses:rows.slice(0,100).map(r=>{const p=parse(r.data);return {id:r.user_id,business:clean(p.legalName)||clean(p.business),email:clean(p.email)}}),more:rows.length>100,prices:subscriberPlanChoices(env,null)};
 }
 const row=await db.prepare('SELECT data,accepted_at FROM novatek_profiles WHERE user_id=?').bind(id).first();
 if(!row)return {error:'Business profile not found.'};
 const p=parse(row.data),suffix=env.STRIPE_MODE==='live'?'_live':'',subTable='novatek_subscriptions'+suffix,contactTable='novatek_billing_contacts'+suffix,checkoutTable='novatek_checkout_sessions'+suffix;
 const sub=await exists(db,subTable)?await db.prepare('SELECT status,plan,cycle,period_end,cancel_at_end FROM '+subTable+' WHERE user_id=?').bind(id).first():null;
 const contact=await exists(db,contactTable)?await db.prepare('SELECT email FROM '+contactTable+' WHERE user_id=?').bind(id).first():null;
 const pending=await exists(db,checkoutTable)?await db.prepare('SELECT plan,cycle,expires FROM '+checkoutTable+' WHERE user_id=? AND expires>?').bind(id,Date.now()).first():null;
 const order={business:clean(p.legalName)||clean(p.business),address:['billingLine1','billingLine2','billingCity','billingRegion','billingPostal','billingCountry'].map(k=>clean(p[k])).filter(Boolean).join(', '),signer:clean(p.user),recipient:clean(contact?.email)||clean(p.email),industry:[serviceTerminology(clean(p.industry)),clean(p.category)].filter(Boolean).join(' · ')};
 return {id,order,industry:clean(p.industry),category:clean(p.category),emailSource:contact?'Verified billing account':'Business profile — confirm the signup email',subscription:sub,checkout:pending,prices:subscriberPlanChoices(env,id),mode:env.STRIPE_MODE||'unconfigured'};
}
