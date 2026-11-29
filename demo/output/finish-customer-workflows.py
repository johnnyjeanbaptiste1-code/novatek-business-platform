from pathlib import Path
root=Path(__file__).resolve().parents[1]
p=root/'worker/index.js'
s=p.read_text(encoding='utf-8')
old="if(url.pathname.startsWith('/api/onboarding'))return onboardingEndpoint(request,env);"
new="""if(url.pathname.startsWith('/api/onboarding')){const response=await onboardingEndpoint(request,env);if(response.ok&&request.method==='POST'&&['/api/onboarding/sign','/api/onboarding/revoke'].includes(url.pathname)){try{const record=await env.DB.prepare('SELECT owner FROM novatek_packages WHERE id=?').bind(url.searchParams.get('id')).first();if(record)await reconcileWorkflows(env,record.owner)}catch{console.error('Workflow evaluation deferred until next refresh.')}}return response;}"""
assert old in s
p.write_text(s.replace(old,new),encoding='utf-8')
p=root/'worker/customer-workflows.js';s=p.read_text(encoding='utf-8').replace('!body.reviewed','body.reviewed!==true');p.write_text(s,encoding='utf-8')
p=root/'dist/customer-portal.js';s=p.read_text(encoding='utf-8').replace("${encodeURIComponent(p.id)}\">${t('Review exact document')}","${encodeURIComponent(p.id)}&portal=${encodeURIComponent(id)}\">${t('Review exact document')}");p.write_text(s,encoding='utf-8')
p=root/'dist/sign-package.js';s=p.read_text(encoding='utf-8');s+="""
const portalReturn=new URL(location.href).searchParams.get('portal');
if(/^[a-f0-9-]{36}$/i.test(portalReturn||'')){const back=document.createElement('a');back.href='/customer-portal.html?id='+portalReturn;const labels={en:'Back to customer portal',fr:'Retour au portail client',ht:'Retounen nan pòtay kliyan an',es:'Volver al portal del cliente'};back.textContent=labels[localStorage.getItem('novatek-language')]||labels.en;document.querySelector('nav').prepend(back,document.createTextNode(' · '));}
""";p.write_text(s,encoding='utf-8')
p=root/'dist/customer-workflows.js';s=p.read_text(encoding='utf-8').replace("documentDetail('quotes',run.source)","state.quotes.some(q=>q.id===run.source)?documentDetail('quotes',run.source):navigate('Quotes')");p.write_text(s,encoding='utf-8')
