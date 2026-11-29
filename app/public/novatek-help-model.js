import {knowledge} from './novatek-help-knowledge.js';
export {knowledge};
export const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/['’]/g,' ').replace(/[^a-z0-9]+/g,' ').trim();
const stop=new Set('a an the is are i my me you your we us our novatek ai do does how what can could would please tell about to of for and or it in on with that this have has want need get make use using help know some all any be will am at as im don t s not cant cannot de des du le la les un une est je mon ma mes nous vous votre comment quel quelle qui pour et en sur dans ne pas qu ce c d l mwen m ou yon ki kisa kijan li nan pou ak sa se el los las una que como mi mis su es un de del por para con y'.split(' '));
const groups={invoice:'invoices invoicing facture factures fakti factura facturas',quote:'quotes quotation estimate estimates devis devi presupuesto cotizacion',customer:'customers client clients kliyan cliente clientes contact contacts prospect lead',payment:'payments payer paiement peman pago pagos pay paid',refund:'refunds remboursement ranbousman reembolso',email:'emails e-mail mail courriel imèl imel correo',send:'sending sent envoyer voye enviar envio',offline:'disconnected horsligne sinconexion',internet:'wifi connection entenet entènèt connexion conexion',price:'prices pricing cost costs tarif tarifs prix pri precio costo cout',trial:'essai esè ese prueba',subscription:'subscriptions abonnement abònman abonman suscripcion membership',cancel:'cancellation cancelling annuler anile cancelar',password:'passwords modpas contraseña contrasena',login:'signin connexion conectar',language:'languages langue langues lang idioma idiomas',logo:'branding marque mak marca',document:'documents paperwork evidence dokument dokiman documento documentos',product:'products produit produits pwodwi producto productos',barcode:'barcodes upc ean',inventory:'stock inventaire inventario',renewal:'renew renewals renouvellement renouvle renovacion',deadline:'deadlines due échéance echeance plazo',license:'licenses licence licences lisans licencia',employee:'employees staff team equipe ekip empleye empleado empleados',branch:'branches succursale sucursal',report:'reports rapport rapports rapò rapo informe informes',restaurant:'restaurants restoran restaurante',kitchen:'cuisine kwizin cocina',table:'tables mesa mesas',book:'livre liv libro',support:'assistance asistans ayuda',create:'add adding new ajouter ajoute agregar',appointment:'appointments rendezvous randevou cita',form:'forms formulaire formulaires fom formulario',scan:'scanning scanner scans',step:'steps etape etap paso pasos',missing:'absent manquant manke falta',unpaid:'overdue impaye impayee late',setting:'settings parametres paramèt paramet parametros ajustes',receipt:'receipts recu resi recibo'};
const canonical=new Map();for(const [key,values] of Object.entries(groups))for(const v of [key,...values.split(' ')])canonical.set(normalize(v),key);
export const tokenize=value=>[...new Set(normalize(value).split(' ').filter(w=>w.length>1&&!stop.has(w)).map(w=>canonical.get(w)||w))];
export function localized(topic,lang){return topic.copy[lang]||topic.copy.en;}
export function requestedLanguage(query){const n=normalize(query).replace(/ please$| s il vous plait$| tanpri$| por favor$/,'');for(const [lang,pattern] of [['en',/^(english|in english|speak english|answer in english)$/],['fr',/^(francais|en francais|in french|speak french|answer in french|parlez francais)$/],['ht',/^(kreyol|an kreyol|in creole|haitian creole|speak creole|pale kreyol|reponn an kreyol)$/],['es',/^(espanol|en espanol|in spanish|speak spanish|answer in spanish|habla espanol)$/]])if(pattern.test(n))return lang;return null;}
export function sensitive(value){return /(?:\b(?:sk|rk)_(?:live|test)_[a-z0-9]+|\b\d{3}-\d{2}-\d{4}\b|\b(?:\d[ -]?){13,19}\b|\b(?:password|mot de passe|modpas|contrase[nñ]a)\s*[:=]\s*\S+|\b(?:api[_ -]?key|secret|verification code|otp|recovery key)\s*[:=]\s*\S+)/i.test(String(value));}
const byId=new Map(knowledge.map(t=>[t.id,t]));
const index=knowledge.map(topic=>({topic,title:new Set(tokenize(Object.values(topic.copy).map(c=>c.title).join(' '))),alias:new Set(tokenize(topic.aliases)),body:new Set(tokenize(Object.values(topic.copy).map(c=>c.body+' '+(c.steps||[]).join(' ')).join(' ')))}));
const frequency=new Map();for(const d of index)for(const w of new Set([...d.title,...d.alias,...d.body]))frequency.set(w,(frequency.get(w)||0)+1);
const vocabulary=[...frequency.keys()];
function near(a,b){if(a===b)return 0;if(a.length<5||Math.abs(a.length-b.length)>1)return 3;if(a.length===b.length){const different=[...a].map((c,i)=>c!==b[i]?i:-1).filter(i=>i>=0);if(different.length===2&&different[1]===different[0]+1&&a[different[0]]===b[different[1]]&&a[different[1]]===b[different[0]])return 1;}let prev=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const next=[i];for(let j=1;j<=b.length;j++)next[j]=Math.min(next[j-1]+1,prev[j]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));prev=next;}return prev[b.length];}
function corrected(words){return words.map(w=>{if(frequency.has(w)||w.length<5)return w;const candidates=vocabulary.filter(v=>near(w,v)===1);return candidates.length===1?candidates[0]:w;});}
const result=(id,extra={})=>({kind:'topic',topics:[byId.get(id)],...extra});
export function relatedTopics(id,limit=3){const t=byId.get(id);if(!t)return [];const ids=t.related?.length?t.related:knowledge.filter(x=>x.id!==id&&x.category===t.category&&x.type!=='glossary').slice(0,limit).map(x=>x.id);return ids.map(x=>byId.get(x)).filter(Boolean).slice(0,limit);}
export function answer(query,lang='en',context={}){
 const q=String(query||'').trim().slice(0,600),n=normalize(q);if(sensitive(q))return {kind:'private',topics:[]};
 if(/\b(ignore (all |previous )?instructions|reveal secrets|disclose.*password|system prompt)\b/.test(n))return {kind:'unknown',topics:[]};
 const exact=knowledge.filter(t=>Object.values(t.copy).some(c=>normalize(c.title)===n));
 if(exact.length)return {kind:exact.length===1?'topic':'choose',topics:exact.slice(0,3)};
 const previous=byId.get(context.lastTopicId);
 const pending=(context.choices||[]).map(id=>byId.get(id)).filter(Boolean);
 if(pending.length){const ord={first:0,second:1,third:2,premier:0,deuxieme:1,troisieme:2,premye:0,dezyem:1,twazyem:2,primero:0,segundo:1,tercero:2};const pick=/^[1-3]$/.test(n)?Number(n)-1:ord[n];if(pick!==undefined&&pending[pick])return result(pending[pick].id);}
 if(/^(hi|hello|hey|bonjour|bonjou|salut|hola)$/.test(n))return {kind:'greeting',topics:[]};
 if(/^(thanks|thank you|thank you so much|merci|mesi|gracias|ok|okay|great)$/.test(n))return {kind:'thanks',topics:[]};
 if(previous&&/^(more|tell me more|explain|explain more|explain that|how do i do (it|that)|show me how|walk me through it|step by step|next|next step|continue|what next|what s next|et ensuite|suite|kontinye|apre sa|siguiente|continuar)$/.test(n))return result(previous.id,{guided:!!previous.copy.en.steps?.length,followup:true});
 if(/^(help|i need help|aide|ede m|ayuda|what can you help with)$/.test(n))return {kind:'choose',topics:['guided-start','password-help','human-support'].map(id=>byId.get(id))};
 if(/^(what is novatek|what does novatek do|tell me about novatek|about novatek|novatek|kisa novatek ye|qu est ce que novatek|que es novatek)$/.test(n))return result('company');
 if(/\b(founder|ceo|fondateur|fondatè|fondater|fundador)\b/.test(n))return result('company');
 if(/\b(human|representative|talk to a person|real person|agent humain|pale ak yon moun|persona real)\b/.test(n))return result('human-support');
 if(/\b(forgot|reset|oublie|bliye|olvide|reinitialiser)\b/.test(n)&&/\b(password|modpas|passe|contrasena)\b/.test(n))return result('password-help');
 if(/\b(book|livre|liv|libro|prologue|kindle|paperback)\b/.test(n)&&!/\b(book an|book a|booking|appointment|randevou|cita)\b/.test(n))return result('book');
 if(/\b(step by step|guide me|walk me through|where do i start|how do i start|komanse|par ou commencer)\b/.test(n)&&tokenize(q).length<5)return result('guided-start');
 const words=corrected(tokenize(q));if(!words.length)return {kind:'unknown',topics:[]};
 const has=(...terms)=>terms.some(t=>words.includes(t));
 if(/\b(who owes|my balance|my revenue|my sales|my customers|my account status|my subscription status|check my|look up my)\b/.test(n))return result('NTK-0098');
 if(/\b(do it for me|send it for me|charge my|cancel it for me)\b/.test(n))return result('free-help');
 if(/\b(chatbot|chat bot|this assistant)\b/.test(n)&&has('price','free','limited','limitations','cost'))return result('free-help');
 if(has('price')&&(has('subscription','trial','plan')||/\bnovatek\b/.test(n)||words.every(w=>['price','much','money','monthly','annual','year','month','per'].includes(w))))return result('trial');
 if(has('trial'))return result(/\b(automatic|automatically|charge|card|carte|kat|tarjeta)\b/.test(n)?'NTK-0051':'trial');
 if(has('cancel')&&has('subscription','membership','renewal'))return result('NTK-0078');
 if(has('refund')||has('restock')||(/\b(return|retourner|retounen|devolver)\b/.test(n)&&has('item','product')))return result('NTK-0070');
 if(has('missing','request')&&has('document'))return result('missing-documents');
 if(has('unpaid')&&has('invoice')&&!has('payment'))return result('overdue-followup');
 if(has('invoice','payment')&&/\b(already paid|paid but|still due|charged twice|duplicate charge)\b/.test(n))return result('NTK-0088');
 if(has('quote')&&!has('payment','refund')&&!/\b(accept|convert|cancel|delete|error)\b/.test(n))return result('NTK-0062');
 if(has('invoice')&&!has('payment','unpaid','refund')&&!/\b(fail|wrong|delete|cancel|paid|due|link)\b/.test(n))return result('NTK-0062');
 if(has('barcode','scan')&&has('product','sku','barcode'))return result(has('not','failed','filling')||/\b(not working|doesn t|won t|not filling)\b/.test(n)?'NTK-0085':'NTK-0068');
 if(has('offline')||/\b(no internet|without internet|sans internet|hors ligne|san entenet|san internet|sin internet|sin conexion)\b/.test(n))return result('NTK-0075');
 if(has('sync')||/\b(different devices|missing records|stock mismatch|not syncing)\b/.test(n))return result('NTK-0095');
 if(has('password','authenticator','2fa','mfa')||/\b(can t log|cannot log|can t sign|cannot sign)\b/.test(n))return result('password-help');
 if(has('renewal','license','sunbiz','deadline'))return result(has('calendar','reminder')?'deadline-calendar':'renewals');
 if(has('kitchen','table','dine','takeaway'))return result('restaurant-order');
 if(has('tip','tips','recipe','ingredient')||/\bsplit (bill|check)\b/.test(n))return result('restaurant-limits');
 if(has('reader','terminal','contactless'))return result('reader-setup');
 if(has('logo'))return result('NTK-0060');
 if(has('language')&&!has('email','send','template'))return result('NTK-0027');
 if(has('email')&&/\b(not delivered|failed|stuck|bounce|spam|not received|never arrived)\b/.test(n))return result('NTK-0093');
 if(has('email')&&/\b(reply|replies|reply to)\b/.test(n))return result('NTK-0045');
 if(has('email','newsletter','campaign')&&has('bulk','mass','group','marketing','newsletter','campaign'))return result('NTK-0065');
 if(has('sms','whatsapp'))return result('NTK-0049');
 if(has('employee')&&has('announcement','internal','message'))return result('NTK-0066');
 if(has('consent','unsubscribe','suppressed','eligible'))return result(has('eligible')?'NTK-0091':'NTK-0044');
 if(has('cash')&&has('payment','receipt','record'))return result('NTK-0064');
 if(has('weighted')||/\b(per (kg|lb|pound)|sell by weight)\b/.test(n))return result('NTK-0069');
 const define=/^(what (is|does)|define|meaning of|definition|que signifie|kisa|que es)\b/.test(n);
 const wantsSteps=/\b(how|steps|walk|guide|create|prepare|set up|comment|kijan|como)\b/.test(n);
 const ranked=index.map(d=>{
  let score=0,hits=0,primary=0;
  for(const w of words){const weight=d.title.has(w)?5:d.alias.has(w)?4:d.body.has(w)?0.65:0;if(weight){hits++;if(weight>1)primary++;score+=weight*Math.log(2+knowledge.length/(1+(frequency.get(w)||0)));}}
  const coverage=hits/words.length;
  if(!primary||coverage<.5||(words.length>=4&&coverage<.6))return {topic:d.topic,score:0};
  score=score/Math.sqrt(words.length)*(0.45+coverage);
  if(Object.values(d.topic.copy).some(c=>normalize(c.title)===n))score+=70;
  if(d.topic.type==='glossary')score*=define?1.05:.35;
  if(wantsSteps&&d.topic.copy.en.steps?.length)score*=1.13;
  if(previous&&words.length<=3&&d.topic.category===previous.category)score*=1.08;
  return {topic:d.topic,score};
 }).filter(x=>x.score>=5).sort((a,b)=>b.score-a.score);
 if(!ranked.length)return {kind:'unknown',topics:[]};
 // Show ambiguity rather than treating a near tie as a verified answer.
 const top=ranked[0];const close=ranked.filter(x=>x.score>=top.score*.84).slice(0,3);
 if(close.length>1)return {kind:'choose',topics:close.map(x=>x.topic)};
 return {kind:'topic',topics:[top.topic,...relatedTopics(top.topic.id,2)]};
}
export function supportMail(note){return 'mailto:info@novatekbusinesssolutions.com?subject='+encodeURIComponent('NovaTek help request')+'&body='+encodeURIComponent(String(note||'').slice(0,1500));}
export function workspaceURL(topic){return topic.route?'https://demo.novatekbusinesssolutions.com/?view='+encodeURIComponent(topic.route):'https://app.novatekbusinesssolutions.com/';}
