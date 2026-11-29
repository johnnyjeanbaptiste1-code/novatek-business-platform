import {readFileSync,writeFileSync} from 'node:fs';
// Only reviewed interface dictionary keys are adapted. Never rewrite saved records,
// URLs, identifiers, typed messages, legal company names, or external provider names.
export const exact=`Outstanding invoices|Outstanding payment requests|Demandes de paiement en attente|Demann peman ki poko regle|Solicitudes de pago pendientes
Recent invoices|Recent payment requests|Demandes de paiement récentes|Dènye demann peman yo|Solicitudes de pago recientes
Invoices awaiting payment|Payment requests awaiting funds|Demandes en attente de fonds|Demann k ap tann fon|Solicitudes pendientes de fondos
Overdue invoices|Past-due payment requests|Demandes de paiement en retard|Demann peman ki anreta|Solicitudes de pago vencidas
Deals ready to close|Funding opportunities ready to confirm|Possibilités de financement à confirmer|Opòtinite finansman pare pou konfime|Oportunidades de financiación listas para confirmar
Branch|Location / chapter|Site / antenne|Lokal / seksyon|Sede / delegación
View stock|View resources|Voir les ressources|Gade resous yo|Ver recursos
Your first invoice|Your first payment request|Votre première demande de paiement|Premye demann peman ou|Su primera solicitud de pago
Prepare your first invoice|Prepare your first payment request|Préparez votre première demande de paiement|Prepare premye demann peman ou|Prepare su primera solicitud de pago
Aim for a first invoice in 15 minutes. Progress is based on saved records, not a timer.|Prepare your first payment request at your own pace. Progress reflects saved records.|Préparez votre première demande de paiement à votre rythme. La progression reflète les données enregistrées.|Prepare premye demann peman ou selon ritm ou. Pwogrè a baze sou dosye ou sove.|Prepare su primera solicitud de pago a su ritmo. El progreso refleja los registros guardados.
Review business details|Review organization details|Vérifier les coordonnées de l’organisation|Revize enfòmasyon òganizasyon an|Revisar los datos de la organización
Add or import customers|Add or import members and supporters|Ajouter ou importer des membres et soutiens|Ajoute oswa enpòte manm ak sipòtè|Agregar o importar miembros y colaboradores
Choose your products or services|Choose programs and resources|Choisir les programmes et ressources|Chwazi pwogram ak resous|Elegir programas y recursos
Invoice status|Payment request status|État de la demande de paiement|Estati demann peman|Estado de la solicitud de pago
Invoice|Payment request|Demande de paiement|Demann peman|Solicitud de pago
Record payment|Record funds received|Enregistrer les fonds reçus|Anrejistre fon resevwa|Registrar fondos recibidos
Overdue payments|Past-due payment requests|Demandes de paiement en retard|Demann peman ki anreta|Solicitudes de pago vencidas
Start a client follow-up|Start a community follow-up|Commencer un suivi communautaire|Kòmanse yon swivi kominotè|Iniciar un seguimiento comunitario
Check in with customer|Reconnect with a member or supporter|Reprendre contact avec un membre ou soutien|Repran kontak ak yon manm oswa sipòtè|Retomar contacto con un miembro o colaborador
Continue a customer journey|Continue community engagement|Poursuivre l’engagement communautaire|Kontinye angajman kominotè|Continuar la participación comunitaria
Follow up on an invoice|Follow up on a payment request|Suivre une demande de paiement|Fè swivi yon demann peman|Dar seguimiento a una solicitud de pago
Select an invoice|Select a payment request|Choisir une demande de paiement|Chwazi yon demann peman|Seleccionar una solicitud de pago
Stock and supply alerts|Supply & resource alerts|Alertes de fournitures et ressources|Alèt founiti ak resous|Alertas de suministros y recursos
Branch order notifications|Location request notifications|Notifications des demandes entre sites|Notifikasyon demann ant lokal|Notificaciones de solicitudes entre sedes
Requests awaiting your store confirmation|Requests awaiting your location confirmation|Demandes en attente de confirmation de votre site|Demann k ap tann konfimasyon lokal ou|Solicitudes pendientes de confirmación de su sede
Find stock at another branch|Find resources at another location|Trouver des ressources sur un autre site|Jwenn resous nan yon lòt lokal|Buscar recursos en otra sede
Product, SKU or branch|Resource, reference or location|Ressource, référence ou site|Resous, referans oswa lokal|Recurso, referencia o sede
Request for customer|Request for a member or program|Demander pour un membre ou programme|Fè demann pou yon manm oswa pwogram|Solicitar para un miembro o programa
Arrange a first conversation|Welcome a new community connection|Accueillir un nouveau contact communautaire|Akeyi yon nouvo kontak kominotè|Dar la bienvenida a un nuevo contacto comunitario
This contact is recorded as a lead. Check their timeline before following up.|This contact is a potential supporter. Review their history before following up.|Ce contact est un soutien potentiel. Consultez son historique avant le suivi.|Kontak sa a se yon sipòtè potansyèl. Revize istwa li anvan swivi.|Este contacto es un posible colaborador. Revise su historial antes del seguimiento.
The fulfilling store receives each request here automatically. Stock and order status refresh while online; customer details are restricted to the handling branches.|The supplying location receives each request here automatically. Resource availability and request status refresh online; participant details remain restricted to the handling locations.|Le site fournisseur reçoit chaque demande ici. La disponibilité des ressources et l’état des demandes s’actualisent en ligne ; les coordonnées des participants restent limitées aux sites concernés.|Lokal ki bay resous yo resevwa chak demann isit. Disponiblite resous ak estati demann mete ajou sou entènèt; se sèlman lokal ki responsab yo ki wè enfòmasyon patisipan yo.|La sede proveedora recibe cada solicitud aquí. La disponibilidad y el estado se actualizan en línea; los datos de participantes se limitan a las sedes responsables.
Business Guardian|Organization Guardian|Gardien de l’organisation|Gadyen òganizasyon an|Guardián de la organización
NovaTek Business Guardian|NovaTek Organization Guardian|Gardien d’organisation NovaTek|Gadyen òganizasyon NovaTek|Guardián de la organización NovaTek
Business settings|Organization settings|Paramètres de l’organisation|Paramèt òganizasyon an|Configuración de la organización
Company|Organization / affiliation|Organisation / affiliation|Òganizasyon / afilyasyon|Organización / afiliación
Owner|Coordinator / administrator|Coordinateur / administrateur|Kowòdonatè / administratè|Coordinador / administrador
Accounts|Partner organizations|Organisations partenaires|Òganizasyon patnè|Organizaciones asociadas
Source leads|Find community connections|Trouver des contacts communautaires|Jwenn kontak kominotè|Buscar contactos comunitarios
AI score|Engagement score|Score d’engagement|Nòt angajman|Puntuación de participación
Branches|Locations & chapters|Sites et antennes|Lokal ak seksyon|Sedes y delegaciones
HR & People|People & volunteers|Personnel et bénévoles|Moun ak volontè|Personal y voluntarios
Billing|Platform subscription|Abonnement à la plateforme|Abònman platfòm|Suscripción a la plataforma
Work|Programs & outreach|Programmes et actions communautaires|Pwogram ak kontak kominotè|Programas y acción comunitaria
Industry activity|Program activity|Activité des programmes|Aktivite pwogram|Actividad de programas
Equity|Net assets summary|Synthèse de l’actif net|Rezime byen nèt|Resumen de activos netos
Owner equity|Net assets|Actif net|Byen nèt|Activos netos
Liabilities + equity|Liabilities + net assets|Passif + actif net|Dèt + byen nèt|Pasivos + activos netos
Total liabilities & equity|Total liabilities & net assets|Total passif et actif net|Total dèt ak byen nèt|Total pasivos y activos netos
Owner contributions|Capital additions|Apports de capital|Kapital ajoute|Aportaciones de capital
Owner distributions|Capital withdrawals|Retraits de capital|Kapital retire|Retiros de capital
Opening equity|Opening net assets|Actif net initial|Byen nèt kòmansman|Activos netos iniciales
Closing equity|Closing net assets|Actif net final|Byen nèt final|Activos netos finales
Changes in owner capital|Changes in recorded net assets|Évolution de l’actif net enregistré|Chanjman nan byen nèt anrejistre|Cambios en activos netos registrados
Changes in owner equity|Changes in recorded net assets|Évolution de l’actif net enregistré|Chanjman nan byen nèt anrejistre|Cambios en activos netos registrados
Sales & collections|Funding & collections|Financement et encaissements|Finansman ak lajan resevwa|Financiación y cobros
Sales & cash|Income & cash|Revenus et trésorerie|Revni ak lajan kach|Ingresos y efectivo
Monthly sales before tax|Monthly revenue before tax|Revenus mensuels avant taxes|Revni mansyèl anvan taks|Ingresos mensuales antes de impuestos
Sales volume|Activity volume|Volume d’activité|Volim aktivite|Volumen de actividad
Break-even sales|Break-even revenue|Revenus au seuil d’équilibre|Revni pou ekilib|Ingresos de equilibrio
Operating profit|Operating surplus / deficit|Excédent / déficit d’exploitation|Sipli / defisi operasyon|Superávit / déficit operativo
Profit change|Change in surplus / deficit|Variation de l’excédent / déficit|Chanjman sipli / defisi|Cambio en superávit / déficit
Profit comparison|Surplus / deficit comparison|Comparaison excédent / déficit|Konparezon sipli / defisi|Comparación de superávit / déficit
net margin|surplus ratio|taux d’excédent|rapò sipli|proporción de superávit
Service / product starting points|Program & resource starting points|Modèles de programmes et ressources|Modèl pwogram ak resous|Modelos de programas y recursos
Product|Resource|Ressource|Resous|Recurso
Service|Program activity|Activité de programme|Aktivite pwogram|Actividad del programa
New product|New resource|Nouvelle ressource|Nouvo resous|Nuevo recurso
Edit product|Edit resource|Modifier la ressource|Modifye resous|Editar recurso
Price|Amount / fee|Montant / frais|Montan / frè|Importe / cuota
Unit price|Unit amount|Montant unitaire|Montan inite|Importe unitario
Profit|Surplus / deficit|Excédent / déficit|Sipli / defisi|Superávit / déficit
Sales|Revenue|Revenus|Revni|Ingresos
Deal|Funding opportunity|Opportunité de financement|Opòtinite finansman|Oportunidad de financiación
Deals|Funding opportunities|Opportunités de financement|Opòtinite finansman|Oportunidades de financiación
Quiet customers|Supporters to reconnect with|Soutiens à recontacter|Sipòtè pou rekontakte|Colaboradores por contactar
Full business brief|Full organization brief|Bilan complet de l’organisation|Rapò konplè òganizasyon|Informe completo de la organización
YOUR AI BUSINESS OPERATING SYSTEM|YOUR ORGANIZATION WORKSPACE|VOTRE ESPACE ORGANISATION|ESPAS TRAVAY ÒGANIZASYON OU|SU ESPACIO DE ORGANIZACIÓN
Customer onboarding|Participant onboarding|Accueil des participants|Akèy patisipan|Incorporación de participantes
How your business is funded|How your organization is funded|Comment votre organisation est financée|Ki jan òganizasyon ou finanse|Cómo se financia su organización
Thank you for your business.|Thank you for supporting our mission.|Merci de soutenir notre mission.|Mèsi paske ou sipòte misyon nou.|Gracias por apoyar nuestra misión.
Thank you for your business!|Thank you for supporting our mission!|Merci de soutenir notre mission !|Mèsi paske ou sipòte misyon nou!|¡Gracias por apoyar nuestra misión!
Funding category|Funding category|Catégorie de financement|Kategori finansman|Categoría de financiación
Fund / designation|Fund / designation|Fonds / affectation|Fon / destinasyon|Fondo / destino
Offerings|Offerings|Offrandes|Ofrann|Ofrendas
Tithes|Tithes|Dîmes|Dim|Diezmos
Donations|Donations|Dons|Don|Donaciones
Grants|Grants|Subventions|Sibvansyon|Subvenciones
Program fees|Program fees|Frais de programme|Frè pwogram|Cuotas de programas
Membership dues|Membership dues|Cotisations|Kotizasyon|Cuotas de membresía
Fundraising proceeds|Fundraising proceeds|Recettes de collecte de fonds|Revni koleksyon fon|Recaudación de fondos
Investment income|Investment income|Revenus de placement|Revni envestisman|Ingresos de inversiones
Other income|Other income|Autres revenus|Lòt revni|Otros ingresos
General fund|General fund|Fonds général|Fon jeneral|Fondo general
Building fund|Building fund|Fonds immobilier|Fon konstriksyon|Fondo de construcción
Community assistance fund|Community assistance fund|Fonds d’aide communautaire|Fon èd kominotè|Fondo de ayuda comunitaria
Missions fund|Missions fund|Fonds de mission|Fon misyon|Fondo de misiones
Education fund|Education fund|Fonds d’éducation|Fon edikasyon|Fondo educativo
Investment funds|Investment funds|Fonds de placement|Fon envestisman|Fondos de inversión
Other designation|Other designation|Autre affectation|Lòt destinasyon|Otro destino
Not classified|Not classified|Non classé|Pa klase|Sin clasificar
Funding categories & designations|Funding categories & designations|Catégories et affectations des fonds|Kategori ak destinasyon fon|Categorías y destinos de fondos
Classification applies to this recorded payment only. It does not create a donation tax receipt or move investment funds.|Classification applies to this recorded payment only. It does not create a donation tax receipt or move investment funds.|Ce classement concerne uniquement le paiement enregistré. Il ne crée pas de reçu fiscal de don et ne déplace aucun placement.|Klasifikasyon sa a konsène peman anrejistre a sèlman. Li pa kreye resi taks pou don ni deplase fon envestisman.|Esta clasificación solo se aplica al pago registrado. No genera un recibo fiscal de don ni mueve fondos de inversión.
Classify funds|Classify funds|Classer les fonds|Klase fon yo|Clasificar fondos
Funding classification saved|Funding classification saved|Classement des fonds enregistré|Klasifikasyon fon an sove|Clasificación de fondos guardada`.split('\n').map(s=>s.split('|'));
// Long UI sentences inherit nonprofit vocabulary without changing their meaning.
const replacements={
 en:[[/\bbusinesses\b/gi,'organizations'],[/\bbusiness\b/gi,'organization'],[/\bcompanies\b/gi,'organizations'],[/\bcompany\b/gi,'organization'],[/\bcustomers\b/gi,'members / supporters'],[/\bcustomer\b/gi,'member / supporter'],[/\bclients\b/gi,'participants'],[/\bclient\b/gi,'participant'],[/\bdeals\b/gi,'opportunities'],[/\bdeal\b/gi,'opportunity'],[/\bproducts\b/gi,'resources'],[/\bproduct\b/gi,'resource'],[/\bnet profit\b/gi,'surplus / deficit'],[/\bprofitability\b/gi,'financial sustainability'],[/\bprofits?\b/gi,'surplus / deficit'],[/\bsales\b/gi,'revenue'],[/\bowner equity\b/gi,'net assets'],[/\bequity\b/gi,'net assets']],
 fr:[[/\bentreprises\b/gi,'organisations'],[/\bentreprise\b/gi,'organisation'],[/\bsociété\b/gi,'organisation'],[/\bclients\b/gi,'membres et soutiens'],[/\bclient\b/gi,'membre ou soutien'],[/\bventes\b/gi,'revenus'],[/\bvente\b/gi,'revenu'],[/\bproduits\b/gi,'ressources'],[/\bproduit\b/gi,'ressource'],[/\bbénéfice net\b/gi,'excédent / déficit'],[/\bbénéfices?\b/gi,'excédent'],[/\brentabilité\b/gi,'viabilité financière']],
 ht:[[/\bbiznis\b/gi,'òganizasyon'],[/\bkliyan\b/gi,'manm / sipòtè'],[/\blavant\b/gi,'revni'],[/\bkonpayi\b/gi,'òganizasyon'],[/\bpwodwi\b/gi,'resous'],[/\bpwodui\b/gi,'resous'],[/\bpwofi\b/gi,'sipli / defisi']],
 es:[[/\bempresas\b/gi,'organizaciones'],[/\bempresa\b/gi,'organización'],[/\bnegocios\b/gi,'organizaciones'],[/\bnegocio\b/gi,'organización'],[/\bclientes\b/gi,'miembros y colaboradores'],[/\bcliente\b/gi,'miembro o colaborador'],[/\bventas\b/gi,'ingresos'],[/\bventa\b/gi,'ingreso'],[/\bproductos\b/gi,'recursos'],[/\bproducto\b/gi,'recurso'],[/\bbeneficios?\b/gi,'superávit'],[/\bganancias?\b/gi,'superávit'],[/\brentabilidad\b/gi,'sostenibilidad financiera']]
};
const excluded=/NovaTek Business Solutions|Better Business Bureau|Google|Sunbiz|USCIS|Stripe|QuickBooks|Business startup|Business plan|Everything in Business|Double the Business|sales tax|tax.*sales|General insurance|insurance sales|salon|Hair|Product demonstration|Business & nonprofit returns|Agency sales administration|Service company|Transportation company|Other industries and business categories|No login required|fictional business|demo business/i;
const keys=readFileSync('localization/ui.tsv','utf8').trim().split(/\r?\n/).map(s=>s.split('|'));
const terms={},dictionary={};
for(const [key,fr,ht,es] of keys){if(excluded.test(key)||!replacements.en.some(([re])=>key.match(re)))continue;let target=key;for(const [re,to]of replacements.en)target=target.replace(re,(match)=>match[0]===match[0].toUpperCase()?to[0].toUpperCase()+to.slice(1):to);if(target===key)continue;terms[key]=target;dictionary[target]={};for(const [lang,value]of Object.entries({fr,ht,es})){let result=value;for(const [re,to]of replacements[lang])result=result.replace(re,to);dictionary[target][lang]=result}}
for(const [key,target,fr,ht,es]of exact){terms[key]=target;dictionary[target]={fr,ht,es}}
writeFileSync('dist/organization-terminology.js','// Generated from reviewed UI keys only.\nexport const terms='+JSON.stringify(terms)+';\nexport const dictionary='+JSON.stringify(dictionary)+';\n');
console.log(Object.keys(terms).length+' nonprofit interface adaptations compiled.');
