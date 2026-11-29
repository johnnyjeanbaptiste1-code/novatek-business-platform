import * as AdministrativeServiceModel from './administrative-service-model.js'; window.AdministrativeServiceModel=AdministrativeServiceModel;
import * as RenewalModel from './renewal-model.js';window.RenewalModel=RenewalModel;
import * as PosModel from './pos-model.js';window.PosModel=PosModel;
import * as TaskGuideModel from './task-guide-model.js'; window.TaskGuideModel=TaskGuideModel;
import {platformBrand,platformWorkspace} from './platform-brand.js'; window.NovaTekPlatformBrand={platformBrand,platformWorkspace};
import * as CatalogLookup from './catalog-lookup-model.js'; window.CatalogLookup=CatalogLookup;
import * as CommTemplateLibrary from './communication-template-library.js'; window.CommTemplateLibrary=CommTemplateLibrary;
import * as CampaignModel from './campaign-model.js'; window.CampaignModel=CampaignModel;
import {serviceTerminology} from './service-terminology.js';window.nvServiceTerminology=serviceTerminology;
import * as RealWorkspace from './real-workspace.js';window.RealWorkspace=RealWorkspace;
import * as FileNames from './file-name-model.js';window.FileNames=FileNames;
import * as PaymentMessages from './payment-message-model.js';window.PaymentMessages=PaymentMessages;
import * as AskActions from './ask-actions-model.js';window.AskActions=AskActions;
import * as ImmigrationDocuments from './immigration-documents-model.js';window.ImmigrationDocuments=ImmigrationDocuments;
import * as ImmigrationWorkflow from './immigration-workflow-model.js';window.ImmigrationWorkflow=ImmigrationWorkflow;
import * as DemoOfferings from './demo-offerings.js'; window.DemoOfferings=DemoOfferings;
import * as TradeModel from './trade-model.js'; window.TradeModel=TradeModel;
import * as MenuPackages from './menu-packages.js'; window.MenuPackages=MenuPackages;
import * as DailyActionModel from './daily-action-model.js';window.DailyActionModel=DailyActionModel;
import * as OperationsModel from './operations-model.js';window.OperationsModel=OperationsModel;
import * as StartModel from './start-model.js';window.StartModel=StartModel;
import * as FulfillmentModel from './fulfillment-model.js';window.FulfillmentModel=FulfillmentModel;
import * as ReconciliationSources from './reconciliation-sources.js';window.ReconciliationSources=ReconciliationSources;
import * as StockAlerts from './stock-alert-model.js';window.StockAlerts=StockAlerts;
import * as CashPlanning from './cash-planning-model.js'; window.CashPlanning=CashPlanning;
import * as ImmigrationPDF from './immigration-pdf.js'; window.ImmigrationPDF=ImmigrationPDF;
import * as ReconciliationModel from './reconciliation-model.js'; window.ReconciliationModel=ReconciliationModel;
import * as ScenarioModel from './scenario-model.js'; window.ScenarioModel=ScenarioModel;
import * as CommunicationsModel from './communications-model.js'; window.CommunicationsModel=CommunicationsModel;
import * as PeopleModel from './people-model.js'; window.PeopleModel=PeopleModel;
import * as IndustryConfig from './industry-config.js'; window.IndustryConfig=IndustryConfig;
import * as FlowModel from './flow-model.js'; window.FlowModel=FlowModel;
import * as BranchOffline from './branch-offline.js'; window.BranchOffline=BranchOffline;
import * as BranchModel from './branch-model.js'; window.BranchModel=BranchModel;
import * as BranchDemoData from './branch-demo-data.js'; window.BranchDemoData=BranchDemoData;
import * as CurrencyOptions from './currency-options.js'; window.CurrencyOptions=CurrencyOptions;
import * as VendorModel from './vendor-model.js'; window.VendorModel=VendorModel;
import {rememberOfflineSession,readOfflineSession,clearOfflineSession,rememberTrustedDevice,readTrustedDevice,clearTrustedDevice,renewTrustedDevice} from './offline-session.js';
import {configuration,authClient,authHeaders,profileRequest,signOut} from './auth-client.js';
import {clearAccountDevice,confirmDeviceSignOut,installDevicePrivacy} from './device-privacy.js';
window.nvStorageKey=key=>key;
window.nvSecurity=authClient;
import * as ImmigrationModel from './immigration-model.js'; window.ImmigrationModel=ImmigrationModel;
const scripts=['business-branding.js','workflow-language.js','usage-limits.js','message-languages.js','sync.js','offline.js','document-picker.js','messages.js','payment-message-ui.js','merchant-invoice-ui.js','receipt-print.js','greetings.js','address-search.js','onboarding.js','best-immigration-engagement.js','notifications.js','payment-recipients.js','customer-capture.js','immigration-forms.js','immigration-vault.js','immigration-documents.js','immigration-person-intake.js','file-management.js','reports.js','industry-library.js','barcode-scanner.js','catalog-import.js','catalog-autofill.js','landing/plans.js','billing.js','team-seats.js','mobile.js','business-directory.js','business-profile.js','review-actions.js','next-step.js','guardian-model.js','guardian.js','ask-actions.js','vendors.js','branches.js','branch-continuity.js','branch-workspace.js','branch-demo-charts.js','people.js','people-clock.js','source-details.js','flow-workspace.js','user-guide.js','workflow-efficiency.js','customer-workflows.js','experience.js','finance-workspace.js','scenario-analysis.js','stock-alerts.js','fulfillment.js','foundation-ui.js','operations-ui.js','journey-ui.js','start-workflow.js','daily-action.js','security-settings.js','input-pickers.js','reason-pickers.js','price-compare.js','demo-workspace.js','menu-package-ui.js','trade-ui.js','category-ui.js','demo-offerings-ui.js','nonprofit-ui.js','communications.js','communication-suite.js','share-communications.js','task-guide.js','pos.js','restaurant.js','pos-terminal.js','renewals.js','administrative-service-ui.js','app.js'];
async function load(){const hints=scripts.map(src=>{const link=document.createElement('link');link.rel='preload';link.as='script';link.href=src;document.head.append(link);return link});try{for(const src of scripts)await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=()=>reject(new Error('Workspace file could not load: '+src));document.body.append(s)})}finally{hints.forEach(link=>link.remove())}}
window.nvTrustedOfflineStatus=()=>readTrustedDevice(localStorage)?.user.id===window.nvAccount?.user.id;
window.nvDisableTrustedOffline=()=>clearTrustedDevice(localStorage);
window.nvEnableTrustedOffline=async()=>{
 if(!navigator.onLine||window.nvAccount?.offline)throw Error('Sign in online before enabling offline reopening.');
 const c=await authClient(),{data,error}=await c.auth.getUser();
 if(error||data.user?.id!==window.nvAccount?.user.id)throw Error('Sign in again to synchronize.');
 const {profile}=await profileRequest();
 rememberTrustedDevice(localStorage,data.user,profile);
};
async function openOffline(account){
 window.nvStorageKey=key=>'novatek-account:'+account.user.id+':'+key;
 window.nvAccount={user:account.user,profile:account.profile,entitlement:{role:'customer',unlimited:false},offline:true};
 window.nvNeedsOnlineSignIn=false;
 window.nvAuthHeaders=async()=>{
  if(!navigator.onLine)throw Error('Reconnect to synchronize.');
  const c=await authClient(),{data,error}=await c.auth.getUser();
  if(error||data.user?.id!==account.user.id){window.nvNeedsOnlineSignIn=true;throw Error('Sign in again to synchronize.');}
  window.nvNeedsOnlineSignIn=false;return authHeaders();
 };
 window.nvSignOut=async()=>{if(!confirmDeviceSignOut(localStorage,account.user.id))return;clearAccountDevice(localStorage,sessionStorage,account.user.id);location.replace('/auth.html')};
 await load();
 installDevicePrivacy(account.user.id,window.nvSignOut);
}
function enableFictionalDemo(){window.nvDemoOnly=true;window.nvAccount=null;window.nvStorageKey=key=>'novatek-fictional-demo:'+key;const originalFetch=window.fetch.bind(window);window.fetch=(input,options)=>{const u=new URL(typeof input==='string'?input:input.url,location.href);if(u.origin===location.origin&&u.pathname.startsWith('/api/')&&!(u.pathname==='/api/immigration/forms'&&(!options?.method||options.method==='GET')))return Promise.resolve(new Response(JSON.stringify({error:'Fictional demo: external operations are disabled.'}),{status:403,headers:{'Content-Type':'application/json'}}));return originalFetch(input,options)}}
try{
 if(new URLSearchParams(location.search).get('demo')==='1'){const demoParams=new URLSearchParams(location.search);enableFictionalDemo();await load();const requestedIndustry=demoParams.get('industry');const requestedDemo=DemoOfferings.publicOfferingById(requestedIndustry);if(requestedDemo){window.nvChooseDemo(requestedDemo.id);const destination=demoParams.get('view');window.navigate(destination&&window.nvMenuAllows(destination)?destination:'More')}else if(requestedIndustry){window.nvDemoGallery()}else if(new URLSearchParams(location.search).get('choose')==='1')window.nvDemoGallery();}else{
 let tabAccount=readOfflineSession(sessionStorage),trustedAccount=readTrustedDevice(localStorage);
 // A surviving tab belonging to another account must never open the trusted account.
 let tabUserId;try{tabUserId=JSON.parse(sessionStorage.getItem('novatek-auth-session'))?.user?.id}catch{}
 if(trustedAccount&&tabUserId&&tabUserId!==trustedAccount.user.id)trustedAccount=null;
 const offlineAccount=!navigator.onLine?(tabAccount||trustedAccount):null;
 if(offlineAccount)await openOffline(offlineAccount);
 else{
  let cfg;try{cfg=await configuration()}catch(err){if((!navigator.onLine||err.name==='TypeError')&&(tabAccount||trustedAccount)){await openOffline(tabAccount||trustedAccount);cfg={localOpened:true};}else if(!navigator.onLine&&localStorage.getItem('novatek-auth-mode')==='preview')cfg={enabled:false};else throw err}
  if(cfg.enabled){
   if(!cfg.configured)throw new Error('Account service configuration is incomplete. Please contact support.');
   const c=await authClient(),{data,error}=await c.auth.getUser();
   if(error||!data.user){clearOfflineSession(sessionStorage);location.replace(new URLSearchParams(location.search).get('view')==='Billing'?'/auth.html?next=Billing':'/auth.html');}
   else{
    const assurance=await c.auth.mfa.getAuthenticatorAssuranceLevel();if(assurance.error)throw assurance.error;if(assurance.data.nextLevel==='aal2'&&assurance.data.currentLevel!=='aal2'){location.replace('/auth.html');throw Error('Authentication code required');}
    const {profile,entitlement}=await profileRequest();
    if(!profile){clearTrustedDevice(localStorage);location.replace('/auth.html');}
    else{
     rememberOfflineSession(sessionStorage,data.user,profile);renewTrustedDevice(localStorage,data.user,profile);
     window.nvStorageKey=key=>'novatek-account:'+data.user.id+':'+key;
     window.nvAccount={user:data.user,profile,entitlement};window.nvAuthHeaders=authHeaders;window.nvSignOut=signOut;
     c.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){clearOfflineSession(sessionStorage);clearTrustedDevice(localStorage);location.replace('/auth.html')}});
     await load();
     installDevicePrivacy(data.user.id,window.nvSignOut);
    }
   }
  }else if(!cfg.localOpened){enableFictionalDemo();await load();}
 }
}}catch{document.getElementById('app').innerHTML='<main style="max-width:520px;margin:10vh auto;padding:24px"><h1>Connect to continue</h1><p>Sign in online to open your workspace or renew trusted-device access. Saved records have not been removed.</p><button onclick="location.reload()">Retry</button><p><a href="/auth.html">Go to login</a></p></main>'}

