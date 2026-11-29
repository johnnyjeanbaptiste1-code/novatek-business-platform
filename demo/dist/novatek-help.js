import {knowledge,answer,localized,sensitive,supportMail,workspaceURL,relatedTopics,requestedLanguage} from './novatek-help-model.js';
const copy={
 en:{help:'NovaTek help',sub:'Answers & step-by-step guidance',welcome:'Hi! What would you like to know about NovaTek?',intro:'Choose a topic or type a question. I use prepared NovaTek information; I cannot see your private records.',language:'Language',topic:'Browse all topics',placeholder:'Ask about NovaTek or how to do a task…',send:'Ask',close:'Close help',clear:'Clear chat',privacy:'Questions stay in this tab. No paid AI calls. Do not enter passwords, card numbers or private documents.',action:'Take action',pick:'Choose an action',open:'Open this workspace tool',website:'Open NovaTek website',email:'Write to NovaTek support',call:'Call 866-576-2808',note:'Your note to support (optional)',draft:'Open email draft',notSent:'Your email app opens a draft. Review it and send it yourself.',unknown:'I don’t have a verified answer to that question. Try a topic below or contact NovaTek so the team can help.',choose:'I found a few possible topics. Which one do you mean?',private:'Please keep passwords, keys and personal identifiers out of this chat. I haven’t sent or saved that text.',english:'This detailed answer is currently available in English.',source:'Source: NovaTek help • reviewed October 11, 2026',limits:'Features depend on your plan, permissions and enabled connections.',denied:'This screen is not available with your current workspace access.',related:'Related topics',go:'Continue',learn:'What can NovaTek do?',cost:'Trial & pricing',start:'Get started',talk:'Contact the team'},
 fr:{help:'Aide NovaTek',sub:'Réponses et conseils étape par étape',welcome:'Bonjour ! Que souhaitez-vous savoir sur NovaTek ?',intro:'Choisissez un sujet ou posez une question. J’utilise les informations préparées par NovaTek ; je ne vois pas vos données privées.',language:'Langue',topic:'Parcourir tous les sujets',placeholder:'Une question sur NovaTek ou une tâche…',send:'Demander',close:'Fermer l’aide',clear:'Effacer',privacy:'Les questions restent dans cet onglet. Aucun appel IA payant. Ne saisissez pas de mots de passe, cartes ou documents privés.',action:'Agir',pick:'Choisir une action',open:'Ouvrir cet outil',website:'Ouvrir le site NovaTek',email:'Écrire à l’assistance NovaTek',call:'Appeler le 866-576-2808',note:'Votre note à l’assistance (facultatif)',draft:'Ouvrir un brouillon e-mail',notSent:'Votre messagerie ouvre un brouillon. Vérifiez-le et envoyez-le vous-même.',unknown:'Je n’ai pas de réponse vérifiée. Essayez un sujet ci-dessous ou contactez NovaTek.',choose:'Plusieurs sujets peuvent correspondre. Lequel souhaitez-vous ?',private:'Ne partagez pas de mots de passe, clés ou identifiants personnels ici. Ce texte n’a été ni envoyé ni enregistré.',english:'Cette réponse détaillée est actuellement disponible en anglais.',source:'Source : aide NovaTek • révision du 11 octobre 2026',limits:'Les fonctions dépendent de votre formule, de vos accès et des connexions activées.',denied:'Cet écran n’est pas disponible avec vos accès actuels.',related:'Sujets associés',go:'Continuer',learn:'Que propose NovaTek ?',cost:'Essai et tarifs',start:'Bien démarrer',talk:'Contacter l’équipe'},
 ht:{help:'Èd NovaTek',sub:'Repons ak gid etap pa etap',welcome:'Bonjou! Kisa ou ta renmen konnen sou NovaTek?',intro:'Chwazi yon sijè oswa tape yon kesyon. Mwen sèvi ak enfòmasyon NovaTek prepare; mwen pa wè dosye prive ou.',language:'Lang',topic:'Gade tout sijè yo',placeholder:'Poze yon kesyon sou NovaTek oswa yon travay…',send:'Mande',close:'Fèmen èd',clear:'Efase chat',privacy:'Kesyon yo rete nan onglet sa a. Pa gen apèl AI peye. Pa antre modpas, nimewo kat oswa dokiman prive.',action:'Pran aksyon',pick:'Chwazi yon aksyon',open:'Ouvri zouti sa a',website:'Ouvri sit NovaTek',email:'Ekri asistans NovaTek',call:'Rele 866-576-2808',note:'Nòt pou asistans (si ou vle)',draft:'Ouvri yon bouyon imèl',notSent:'Aplikasyon imèl ou ouvri yon bouyon. Revize li epi voye li ou menm.',unknown:'Mwen pa gen yon repons verifye. Eseye yon sijè anba a oswa kontakte NovaTek.',choose:'Mwen jwenn plizyè sijè. Kiyès ou vle?',private:'Pa pataje modpas, kle oswa idantifyan pèsonèl isit la. Mwen pa voye ni anrejistre tèks sa a.',english:'Repons detaye sa a disponib an anglè pou kounye a.',source:'Sous: èd NovaTek • revize 11 oktòb 2026',limits:'Fonksyon yo depann de plan, pèmisyon ak koneksyon aktive ou.',denied:'Ekran sa a pa disponib ak aksè ou genyen an.',related:'Lòt sijè',go:'Kontinye',learn:'Kisa NovaTek ofri?',cost:'Esè ak pri',start:'Kòmanse',talk:'Kontakte ekip la'},
 es:{help:'Ayuda NovaTek',sub:'Respuestas y orientación paso a paso',welcome:'¡Hola! ¿Qué le gustaría saber sobre NovaTek?',intro:'Elija un tema o escriba una pregunta. Uso información preparada por NovaTek; no puedo ver sus registros privados.',language:'Idioma',topic:'Explorar todos los temas',placeholder:'Pregunte sobre NovaTek o una tarea…',send:'Preguntar',close:'Cerrar ayuda',clear:'Borrar chat',privacy:'Las preguntas quedan en esta pestaña. Sin llamadas de IA de pago. No ingrese contraseñas, tarjetas ni documentos privados.',action:'Tomar acción',pick:'Elegir una acción',open:'Abrir esta herramienta',website:'Abrir el sitio NovaTek',email:'Escribir a soporte NovaTek',call:'Llamar al 866-576-2808',note:'Su nota para soporte (opcional)',draft:'Abrir borrador de correo',notSent:'Su aplicación de correo abre un borrador. Revíselo y envíelo usted mismo.',unknown:'No tengo una respuesta verificada. Pruebe un tema abajo o contacte a NovaTek.',choose:'Encontré varios temas posibles. ¿Cuál necesita?',private:'No comparta contraseñas, claves ni identificadores personales aquí. No he enviado ni guardado ese texto.',english:'Esta respuesta detallada está disponible en inglés por ahora.',source:'Fuente: ayuda NovaTek • revisión del 11 de octubre de 2026',limits:'Las funciones dependen de su plan, permisos y conexiones activadas.',denied:'Esta pantalla no está disponible con sus permisos actuales.',related:'Temas relacionados',go:'Continuar',learn:'¿Qué ofrece NovaTek?',cost:'Prueba y precios',start:'Empezar',talk:'Contactar al equipo'}
};
const extraCopy={"en":{"help":"Chat with NovaTek","greeting":"Hello! I can explain NovaTek, help you find a tool, or walk you through a task. Choose a topic or ask a question.","thanks":"You’re welcome. Ask another question or choose a related topic.","walk":"Guide me step by step","previous":"Previous","next":"Next step","step":"Step","of":"of","allSteps":"Show all steps","finish":"Review the result","guideNote":"This is an instruction guide. Moving to the next step does not save records, send messages or confirm completion.","related":"You may also want to know","search":"Search help topics","category":"Choose a help category","all":"All topics","noMatch":"No matching topics — try another word","notHelpful":"That did not answer my question","tryAgain":"Try a related topic below, add the name of the tool to your question, or contact the team. I cannot look up private account records.","categories":["About NovaTek & plans","Clients & getting work done","Quotes, invoices & money","Products, POS & restaurants","Messages & campaigns","Team & deadlines","Account & troubleshooting","Documents & professional boundaries","Words & definitions"]},"fr":{"help":"Discuter avec NovaTek","greeting":"Bonjour ! Je peux expliquer NovaTek, trouver un outil ou vous guider étape par étape. Choisissez un sujet ou posez une question.","thanks":"Avec plaisir. Posez une autre question ou choisissez un sujet lié.","walk":"Me guider étape par étape","previous":"Précédent","next":"Étape suivante","step":"Étape","of":"sur","allSteps":"Afficher toutes les étapes","finish":"Vérifier le résultat","guideNote":"Ce guide donne des instructions. Passer à l’étape suivante ne sauvegarde aucun dossier, n’envoie aucun message et ne confirme pas la réalisation.","related":"Sujets associés","search":"Rechercher un sujet","category":"Choisir une catégorie","all":"Tous les sujets","noMatch":"Aucun sujet — essayez un autre mot","notHelpful":"Cela ne répond pas à ma question","tryAgain":"Choisissez un sujet lié, ajoutez le nom de l’outil à votre question ou contactez l’équipe. Je ne peux pas consulter vos dossiers privés.","categories":["NovaTek et formules","Clients et tâches","Devis, factures et finances","Produits, caisse et restaurants","Messages et campagnes","Équipe et échéances","Compte et dépannage","Documents et limites professionnelles","Termes et définitions"]},"ht":{"help":"Pale ak NovaTek","greeting":"Bonjou! Mwen ka esplike NovaTek, ede w jwenn yon zouti oswa gide w etap pa etap. Chwazi yon sijè oswa poze yon kesyon.","thanks":"Se yon plezi. Poze yon lòt kesyon oswa chwazi yon sijè ki gen rapò.","walk":"Gide m etap pa etap","previous":"Anvan","next":"Pwochen etap","step":"Etap","of":"sou","allSteps":"Montre tout etap yo","finish":"Verifye rezilta a","guideNote":"Sa a se yon gid enstriksyon. Pase nan pwochen etap la pa sove dosye, voye mesaj oswa konfime travay la fini.","related":"Lòt sijè ki ka itil","search":"Chèche yon sijè","category":"Chwazi yon kategori","all":"Tout sijè yo","noMatch":"Pa gen sijè — eseye yon lòt mo","notHelpful":"Sa pa reponn kesyon mwen an","tryAgain":"Chwazi yon sijè ki gen rapò, ajoute non zouti a nan kesyon ou oswa kontakte ekip la. Mwen pa ka gade dosye prive ou.","categories":["NovaTek ak plan yo","Kliyan ak travay","Devi, fakti ak lajan","Pwodwi, kès ak restoran","Mesaj ak kanpay","Ekip ak dat limit","Kont ak pwoblèm","Dokiman ak limit pwofesyonèl","Mo ak definisyon"]},"es":{"help":"Hablar con NovaTek","greeting":"¡Hola! Puedo explicar NovaTek, ayudarle a encontrar una herramienta o guiarle paso a paso. Elija un tema o haga una pregunta.","thanks":"Con gusto. Haga otra pregunta o elija un tema relacionado.","walk":"Guiarme paso a paso","previous":"Anterior","next":"Paso siguiente","step":"Paso","of":"de","allSteps":"Mostrar todos los pasos","finish":"Revisar el resultado","guideNote":"Esta guía proporciona instrucciones. Pasar al siguiente paso no guarda registros, envía mensajes ni confirma que el trabajo esté completo.","related":"Temas relacionados","search":"Buscar temas de ayuda","category":"Elegir una categoría","all":"Todos los temas","noMatch":"Sin resultados — pruebe otra palabra","notHelpful":"Eso no respondió mi pregunta","tryAgain":"Elija un tema relacionado, añada el nombre de la herramienta a su pregunta o contacte al equipo. No puedo consultar sus registros privados.","categories":["NovaTek y planes","Clientes y tareas","Cotizaciones, facturas y dinero","Productos, caja y restaurantes","Mensajes y campañas","Equipo y plazos","Cuenta y problemas","Documentos y límites profesionales","Términos y definiciones"]}};
for(const lang of Object.keys(copy))Object.assign(copy[lang],extraCopy[lang]);
export function mountNovaTekHelp(options={}){
 if(document.getElementById('novatek-help-host'))return;
 const host=document.createElement('div');host.id='novatek-help-host';host.dataset.userContent='';document.body.append(host);
 const root=host.attachShadow({mode:'open'});
 const style=document.createElement('link');style.rel='stylesheet';style.href=new URL('./novatek-help.css',import.meta.url).href;root.append(style);
 let lang=copy[options.language]?options.language:(copy[document.documentElement.lang]?document.documentElement.lang:'en');
 let opened=false,history=[],previousFocus=null,lastTopicId=null,pendingChoices=[];
 const el=(tag,text,attrs={})=>{const n=document.createElement(tag);if(text)n.textContent=text;for(const [k,v] of Object.entries(attrs)){if(k==='disabled'||k==='hidden')n[k]=Boolean(v);else n.setAttribute(k,String(v));}return n;};
 const button=(text,fn,attrs={})=>{const n=el('button',text,{type:'button',...attrs});n.addEventListener('click',fn);return n;};
 const c=()=>copy[lang];
 function add(entry){history.push(entry);history=history.slice(-30);renderMessages();}
 function choose(id){const topic=knowledge.find(t=>t.id===id);if(topic){lastTopicId=id;pendingChoices=[];add({kind:'topic',id});}}
 function actions(container,topic){
  const detail=el('details'),summary=el('summary',c().action),box=el('div',null,{class:'action-box'});
  const select=el('select',null,{'aria-label':c().pick});
  const choices=[['',c().pick],...(topic?.route?[['open',c().open]]:[]),['website',c().website],['email',c().email],['call',c().call]];
  choices.forEach(([v,t])=>select.append(el('option',t,{value:v})));
  const note=el('textarea',null,{placeholder:c().note,'aria-label':c().note,maxlength:1500,rows:3,hidden:true});
  const status=el('p',null,{role:'status',class:'small'});
  const run=button(c().go,()=>{
   if(select.value==='open'){
    if(options.navigate){if(options.navigate(topic.route)===false){status.textContent=c().denied;return;}setOpen(false);}
    else location.assign(workspaceURL(topic));
   }else if(select.value==='website')location.assign('https://app.novatekbusinesssolutions.com/');
   else if(select.value==='call')location.assign('tel:+18665762808');
   else if(select.value==='email'){
    if(sensitive(note.value)){status.textContent=c().private;return;}
    location.href=supportMail(note.value);status.textContent=c().notSent;
   }
  },{class:'primary',disabled:true});
  select.addEventListener('change',()=>{note.hidden=select.value!=='email';run.disabled=!select.value;run.textContent=select.value==='email'?c().draft:c().go;status.textContent=select.value==='email'?c().notSent:'';});
  box.append(select,note,run,status);detail.append(summary,box);container.append(detail);
 }
 let log,input,panel,launcher;
 function renderMessages(){
  log.replaceChildren();
  const welcome=el('article',null,{class:'bubble'});welcome.append(el('strong',c().welcome),el('p',c().intro));log.append(welcome);
  for(const entry of history){
   const row=el('article',null,{class:entry.kind==='user'?'bubble user':'bubble'});
   if(entry.kind==='user')row.textContent=entry.text;
   else if(entry.kind==='topic'){
    const topic=knowledge.find(t=>t.id===entry.id),a=localized(topic,lang);
    if(!topic.copy[lang])row.append(el('p',c().english,{class:'small'}));
    const content=el('div',null,{lang:topic.copy[lang]?lang:'en'});content.append(el('strong',a.title),el('p',a.body));
    if(a.steps?.length){
     if(Number.isInteger(entry.step)){
      entry.step=Math.min(entry.step,a.steps.length-1);
      const guide=el('div',null,{class:'walkthrough'});
      guide.append(el('strong',c().step+' '+(entry.step+1)+' '+c().of+' '+a.steps.length),el('p',a.steps[entry.step]),el('p',c().guideNote,{class:'small'}));
      const controls=el('div',null,{class:'walk-controls'});
      controls.append(button(c().previous,()=>{entry.step--;renderMessages();},{disabled:entry.step===0}));
      if(entry.step<a.steps.length-1)controls.append(button(c().next,()=>{entry.step++;renderMessages();},{class:'primary'}));
      else guide.append(el('p',c().finish+': '+(a.check||c().limits)));
      controls.append(button(c().allSteps,()=>{delete entry.step;renderMessages();}));guide.append(controls);content.append(guide);
     }else{const list=el('ol');a.steps.forEach(s=>list.append(el('li',s)));content.append(list,button(c().walk,()=>{entry.step=0;renderMessages();},{class:'primary'}));}
    }
    row.append(content,el('p',c().limits,{class:'small'}),el('p',({en:'NovaTek help',fr:'Aide NovaTek',ht:'Èd NovaTek',es:'Ayuda NovaTek'})[lang]+' · '+topic.reviewed,{class:'source'}));actions(row,topic);
    const related=relatedTopics(topic.id);if(related.length){const box=el('div',null,{class:'related'});box.append(el('strong',c().related));for(const t of related)box.append(button(localized(t,lang).title,()=>choose(t.id),{class:'suggestion'}));row.append(box);}
    row.append(button(c().notHelpful,()=>{pendingChoices=related.map(t=>t.id);add({kind:'tryAgain',ids:pendingChoices});},{class:'quiet'}));
   }else{
    row.append(el('p',c()[entry.kind]||c().unknown));
    if(entry.ids)for(const id of entry.ids){const t=knowledge.find(t=>t.id===id);row.append(button(localized(t,lang).title,()=>choose(id),{class:'suggestion'}));}
    if(entry.kind==='unknown')row.append(button(c().talk,()=>choose('contact'),{class:'suggestion'}));
    actions(row);
   }
   log.append(row);
  }
  const last=log.lastElementChild;if(last)log.scrollTop+=last.getBoundingClientRect().top-log.getBoundingClientRect().top;
 }
 function setOpen(value){opened=value;panel.hidden=!value;launcher.setAttribute('aria-expanded',String(value));if(value){previousFocus=document.activeElement;input.focus();}else if(previousFocus?.isConnected)previousFocus.focus();else launcher.focus();}
 function render(){
  [...root.children].filter(n=>n!==style).forEach(n=>n.remove());
  launcher=button('✦ '+c().help,()=>setOpen(!opened),{class:'launcher','aria-expanded':String(opened),'aria-controls':'help-panel'});
  panel=el('section',null,{id:'help-panel',role:'dialog','aria-label':c().help,lang});panel.hidden=!opened;
  const header=el('header'),brand=el('div',null,{class:'brand'}),logo=el('img',null,{src:options.logo||'/novatek-brand-0.png',alt:'NovaTek AI',width:88,height:38});
  brand.append(logo,el('div',c().sub));header.append(brand,button('×',()=>setOpen(false),{'aria-label':c().close,class:'close'}));
  const tools=el('div',null,{class:'tools'}),language=el('select',null,{'aria-label':c().language});
  for(const [id,name] of [['en','English'],['fr','Français'],['ht','Kreyòl ayisyen'],['es','Español']])language.append(el('option',name,{value:id}));
  language.value=lang;language.addEventListener('change',()=>{lang=language.value;render();root.querySelector('select').focus();});
  tools.append(language,button(c().clear,()=>{history=[];lastTopicId=null;pendingChoices=[];renderMessages();input.focus();},{class:'quiet'}));
  const topicTools=el('div',null,{class:'topic-tools'});
  const category=el('select',null,{'aria-label':c().category});category.append(el('option',c().all,{value:''}));
  ['about','clients','money','sales','messages','operations','account','documents','terms'].forEach((id,i)=>category.append(el('option',c().categories[i],{value:id})));
  const search=el('input',null,{type:'search',placeholder:c().search,'aria-label':c().search,maxlength:80});
  const picker=el('select',null,{'aria-label':c().topic,class:'topics'});
  const filter=()=>{picker.replaceChildren(el('option',c().topic,{value:''}));const term=search.value.toLocaleLowerCase();const matches=knowledge.filter(t=>(!category.value||t.category===category.value)&&(!term||(localized(t,lang).title+' '+t.copy.en.title+' '+t.aliases).toLocaleLowerCase().includes(term)));for(const t of matches.sort((a,b)=>localized(a,lang).title.localeCompare(localized(b,lang).title,lang)))picker.append(el('option',localized(t,lang).title+(!t.copy[lang]?' [English]':''),{value:t.id}));if(!matches.length)picker.firstChild.textContent=c().noMatch;};
  category.addEventListener('change',filter);search.addEventListener('input',filter);filter();topicTools.append(category,search);
  picker.addEventListener('change',()=>{if(picker.value)choose(picker.value);picker.value='';});
  log=el('div',null,{class:'messages',role:'log','aria-live':'polite','aria-relevant':'additions','aria-label':c().help,tabindex:0});
  const suggestions=el('div',null,{class:'quick'});for(const [id,label] of [['company','learn'],['trial','cost'],['guide-0','start'],['contact','talk']])suggestions.append(button(c()[label],()=>choose(id),{class:'chip'}));
  const form=el('form');input=el('input',null,{type:'text',placeholder:c().placeholder,'aria-label':c().placeholder,maxlength:600,autocomplete:'off'});
  form.append(input,el('button',c().send,{type:'submit',class:'primary'}));form.addEventListener('submit',e=>{e.preventDefault();const q=input.value.trim();if(!q)return;input.value='';const requested=requestedLanguage(q);if(requested){lang=requested;render();input.focus();return;}const result=answer(q,lang,{lastTopicId,choices:pendingChoices});pendingChoices=result.kind==='choose'?result.topics.map(t=>t.id):[];if(result.kind!=='private')history.push({kind:'user',text:q});if(result.kind==='topic'){lastTopicId=result.topics[0].id;add({kind:'topic',id:lastTopicId,...(result.guided?{step:0}:{})});}else add({kind:result.kind,ids:result.topics.map(t=>t.id)});input.focus();});
  const footer=el('footer');footer.append(el('p',c().privacy),el('a','866-576-2808',{href:'tel:+18665762808'}),document.createTextNode(' · '),el('a','info@novatekbusinesssolutions.com',{href:'mailto:info@novatekbusinesssolutions.com'}));
  panel.append(header,tools,topicTools,picker,log,suggestions,form,footer);root.append(panel,launcher);renderMessages();
 }
 root.addEventListener('keydown',e=>{if(e.key==='Escape'&&opened){e.preventDefault();setOpen(false);}});
 render();
 return {clear(){history=[];lastTopicId=null;pendingChoices=[];renderMessages();}};
}
if(document.querySelector('script[data-novatek-help="public"]'))mountNovaTekHelp();
