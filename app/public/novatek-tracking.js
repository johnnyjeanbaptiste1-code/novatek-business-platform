/* Public landing page only. No CRM values, form contents or customer identifiers. */
(()=>{
 'use strict';
 const tag=document.getElementById('novatek-public-tracking');
 const publicPaths=new Set(['/','/index.html']);
 const sections=new Set(['','#features','#industries','#how-it-works','#contact','#pricing']);
 const eligible=()=>publicPaths.has(location.pathname)&&!['view','token','code','access_token','customer','invoice','id'].some(k=>new URLSearchParams(location.search).has(k));
 if(!tag||window.nvPublicTracking||!eligible()||navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'||window.doNotTrack==='1')return;
 const ga=tag.dataset.ga,meta=tag.dataset.meta;if(!/^G-[A-Z0-9]+$/.test(ga)||!/^\d+$/.test(meta))return;
 window.nvPublicTracking=true;
 const load=(src,id)=>{if(document.getElementById(id))return;const s=document.createElement('script');s.id=id;s.async=true;s.src=src;document.head.append(s)};
 window.dataLayer=window.dataLayer||[];window.gtag=window.gtag||function(){window.dataLayer.push(arguments)};
 window.gtag('js',new Date());
 // Manual pageviews require GA Enhanced Measurement history pageviews to be OFF.
 window.gtag('config',ga,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:location.origin+location.pathname});
 if(!window.fbq){const n=window.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!window._fbq)window._fbq=n;n.push=n;n.loaded=true;n.version='2.0';n.queue=[];}
 window.fbq('set','autoConfig',false,meta);window.fbq('init',meta);
 let previous='';
 const view=()=>{if(!eligible())return;const hash=sections.has(location.hash)?location.hash:'';const route=location.origin+location.pathname+hash;if(route===previous)return;const ref=previous;previous=route;window.gtag('event','page_view',{send_to:ga,page_location:route,page_title:'NovaTek AI Business Management Platform',page_referrer:ref});window.fbq('trackSingle',meta,'PageView');};
 view();
 load('https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(ga),'novatek-google-tag');
 load('https://connect.facebook.net/en_US/fbevents.js','novatek-meta-pixel');
 for(const method of ['pushState','replaceState']){const original=history[method];history[method]=function(...args){const result=original.apply(this,args);queueMicrotask(view);return result}}
 addEventListener('popstate',view);addEventListener('hashchange',view);
})();
