// Public landing-page links point to the existing private platform preview.
const platformURL=['127.0.0.1','localhost'].includes(location.hostname)?location.origin+'/':'https://demo.novatekbusinesssolutions.com/';
document.querySelectorAll('[data-platform]').forEach(a=>{const url=new URL(platformURL);if(a.dataset.view)url.searchParams.set('view',a.dataset.view);a.href=url.href});
const translations={};
const rows=`Orders|Commandes|Kòmand|Pedidos
Expenses|Dépenses|Depans|Gastos
Reports|Rapports|Rapò|Informes
Explore the live interactive platform or contact our team in Lauderdale Lakes, Florida.|Explorez la plateforme interactive ou contactez notre équipe à Lauderdale Lakes, en Floride.|Eksplore platfòm entèaktif la oswa kontakte ekip nou nan Lauderdale Lakes, Florid.|Explora la plataforma interactiva o contacta a nuestro equipo en Lauderdale Lakes, Florida.
Pricing|Tarifs|Pri|Precios
AI Assistant|Assistant IA|Asistan AI|Asistente IA
Client Follow-up|Suivi client|Swivi kliyan|Seguimiento de clientes
Team & Roles|Équipe et rôles|Ekip ak wòl|Equipo y roles
Lauderdale Lakes, Florida|Lauderdale Lakes, Floride|Lauderdale Lakes, Florid|Lauderdale Lakes, Florida
Your AI Business Operating System. Tell it. It gets done.|Votre système de gestion d’entreprise IA. Dites-le. C’est fait.|Sistèm AI pou jere biznis ou. Di li. Sa fèt.|Tu sistema operativo empresarial con IA. Dilo. Se hace.
Accounting|Comptabilité|Kontablite|Contabilidad
Track income, expenses, payments, and your business finances.|Suivez les revenus, dépenses, paiements et finances de votre entreprise.|Swiv revni, depans, peman ak finans biznis ou.|Controla los ingresos, gastos, pagos y finanzas de tu negocio.
Client follow-up|Suivi client|Swivi kliyan|Seguimiento de clientes
Keep conversations, reminders, and next steps connected to each client.|Gardez les conversations, rappels et prochaines étapes liés à chaque client.|Kenbe konvèsasyon, rapèl ak pwochen etap yo konekte ak chak kliyan.|Vincula conversaciones, recordatorios y próximos pasos a cada cliente.
Team & roles|Équipe et rôles|Ekip ak wòl|Equipo y roles
Organize your team and assign roles across your workspace.|Organisez votre équipe et attribuez des rôles dans votre espace de travail.|Òganize ekip ou epi bay wòl nan espas travay ou.|Organiza tu equipo y asigna roles en tu espacio de trabajo.
See profit and loss, cash flow, forecasts, and clear visual reports.|Consultez les résultats, flux de trésorerie, prévisions et rapports visuels.|Gade pwofi ak pèt, koule lajan, previzyon ak rapò vizyèl.|Consulta pérdidas y ganancias, flujo de caja, previsiones e informes visuales.
Features|Fonctionnalités|Fonksyonalite|Funciones
How it works|Comment ça marche|Kijan li mache|Cómo funciona
Contact|Contact|Kontak|Contacto
Try the demo|Essayer la démo|Eseye demo a|Probar la demo
ONE SMARTER WAY TO RUN YOUR BUSINESS|UNE FAÇON PLUS INTELLIGENTE DE GÉRER VOTRE ENTREPRISE|YON PI BON FASON POU JERE BIZNIS OU|UNA FORMA MÁS INTELIGENTE DE GESTIONAR TU NEGOCIO
Your business,|Votre entreprise,|Biznis ou,|Tu negocio,
under control.|sous contrôle.|anba kontwòl.|bajo control.
Manage customers, products, orders, quotes, invoices, expenses, and daily tasks in one clear workspace—with AI that understands English, French, Haitian Creole, and Spanish.|Gérez vos clients, produits, commandes, devis, factures, dépenses et tâches quotidiennes dans un seul espace clair, avec une IA qui comprend l’anglais, le français, le créole haïtien et l’espagnol.|Jere kliyan, pwodwi, kòmand, devi, fakti, depans ak travay chak jou nan yon sèl espas klè, ak yon IA ki konprann anglè, fransè, kreyòl ayisyen ak panyòl.|Gestiona clientes, productos, pedidos, cotizaciones, facturas, gastos y tareas diarias en un solo espacio, con IA que entiende inglés, francés, criollo haitiano y español.
Explore the live interactive platform|Explorer la plateforme interactive en ligne|Eksplore platfòm entèaktif la|Explorar la plataforma interactiva en línea
Call 954-478-6306|Appeler le 954-478-6306|Rele 954-478-6306|Llamar al 954-478-6306
7-day free trial|Essai gratuit de 7 jours|Esè gratis pandan 7 jou|Prueba gratis de 7 días
Works on phone and desktop|Fonctionne sur téléphone et ordinateur|Mache sou telefòn ak òdinatè|Funciona en móvil y ordenador
Workspace|Espace de travail|Espas travay|Espacio de trabajo
Open workspace|Ouvrir l’espace de travail|Louvri espas travay la|Abrir espacio de trabajo
Customers & leads|Clients et prospects|Kliyan ak pwospè|Clientes y prospectos
Products & services|Produits et services|Pwodwi ak sèvis|Productos y servicios
Quotes|Devis|Devi|Cotizaciones
Invoices|Factures|Fakti|Facturas
Financial reports|Rapports financiers|Rapò finansye|Informes financieros
Business settings|Paramètres de l’entreprise|Paramèt biznis|Configuración del negocio
Overview|Aperçu|Apèsi|Resumen
Customers|Clients|Kliyan|Clientes
Catalog|Catalogue|Katalòg|Catálogo
GOOD MORNING|BONJOUR|BONJOU|BUENOS DÍAS
Your business at a glance|Votre entreprise en un coup d’œil|Biznis ou yon sèl kout je|Tu negocio de un vistazo
Today’s sales|Ventes du jour|Lavant jodi a|Ventas de hoy
Open orders|Commandes ouvertes|Kòmand ouvè|Pedidos abiertos
1 ready|1 prête|1 pare|1 listo
Ask NovaTek|Demandez à NovaTek|Mande NovaTek|Pregunta a NovaTek
What do customers still owe me?|Que me doivent encore mes clients ?|Konbyen kliyan yo toujou dwe mwen?|¿Cuánto me deben los clientes?
Invoice sent|Facture envoyée|Fakti voye|Factura enviada
Order ready|Commande prête|Kòmand pare|Pedido listo
Quote ready in seconds|Devis prêt en quelques secondes|Devi pare nan kèk segonn|Cotización lista en segundos
BUILT FOR UNRELIABLE CONNECTIONS|CONÇU POUR LES CONNEXIONS INSTABLES|FÈT POU KONEKSYON KI PA ESTAB|DISEÑADO PARA CONEXIONES INESTABLES
Keep running your business—even without internet.|Continuez à gérer votre entreprise, même sans internet.|Kontinye jere biznis ou, menm san entènèt.|Sigue gestionando tu negocio, incluso sin internet.
Create customers, orders, quotes, invoices, products, and expenses offline. NovaTek saves your work on this device and automatically reconnects when internet returns.|Créez des clients, commandes, devis, factures, produits et dépenses hors ligne. NovaTek enregistre votre travail sur cet appareil et se reconnecte automatiquement au retour d’internet.|Kreye kliyan, kòmand, devi, fakti, pwodwi ak depans san entènèt. NovaTek sove travay ou sou aparèy sa a epi rekonekte otomatikman lè entènèt la retounen.|Crea clientes, pedidos, cotizaciones, facturas, productos y gastos sin conexión. NovaTek guarda tu trabajo en este dispositivo y se reconecta automáticamente cuando vuelve internet.
Email and connected online services require an internet connection.|Le courriel et les services connectés nécessitent internet.|Imèl ak sèvis sou entènèt bezwen yon koneksyon.|El correo y los servicios en línea requieren conexión a internet.
Try it with your business|Essayer avec mon entreprise|Eseye li ak biznis ou|Pruébalo con tu negocio
EVERYDAY BUSINESS, SIMPLIFIED|LE QUOTIDIEN SIMPLIFIÉ|BIZNIS CHAK JOU, PI SENP|EL DÍA A DÍA, SIMPLIFICADO
Less paperwork. More time to grow.|Moins de paperasse. Plus de temps pour grandir.|Mwens papye. Plis tan pou grandi.|Menos papeleo. Más tiempo para crecer.
All the essentials your business needs, brought together in one friendly system.|Tous les outils essentiels de votre entreprise réunis dans un système convivial.|Tout zouti esansyèl biznis ou bezwen reyini nan yon sistèm fasil.|Todo lo esencial para tu negocio, reunido en un sistema sencillo.
Keep contact details, balances, and recent activity organized.|Organisez les coordonnées, soldes et activités récentes.|Òganize detay kontak, balans ak aktivite resan.|Organiza contactos, saldos y actividad reciente.
See it in action|Voir en action|Gade li an aksyon|Ver en acción
Build your catalog and scan products for faster entry.|Créez votre catalogue et scannez les produits pour aller plus vite.|Kreye katalòg ou epi eskane pwodwi pou antre yo pi vit.|Crea tu catálogo y escanea productos para registrarlos más rápido.
Quotes & invoices|Devis et factures|Devi ak fakti|Cotizaciones y facturas
Create professional documents from your saved items.|Créez des documents professionnels à partir de vos articles enregistrés.|Kreye dokiman pwofesyonèl apati atik ou anrejistre yo.|Crea documentos profesionales con tus artículos guardados.
AI assistant|Assistant IA|Asistan IA|Asistente de IA
Ask for reports, messages, translations, and everyday business help.|Demandez des rapports, messages, traductions et de l’aide quotidienne.|Mande rapò, mesaj, tradiksyon ak èd pou biznis chak jou.|Solicita informes, mensajes, traducciones y ayuda diaria.
BUILT FOR REAL WORK|CONÇU POUR LE TRAVAIL RÉEL|FÈT POU TRAVAY TOUTBON|DISEÑADO PARA EL TRABAJO REAL
From conversation to completed task.|De la conversation à la tâche terminée.|Soti nan konvèsasyon rive nan travay fini.|De la conversación a la tarea terminada.
Tell NovaTek what you need in the language you are most comfortable using. Review the result, save it, and keep moving.|Dites à NovaTek ce dont vous avez besoin dans la langue de votre choix. Vérifiez, enregistrez et continuez.|Di NovaTek sa ou bezwen nan lang ou pi alèz la. Verifye rezilta a, sove li epi kontinye.|Dile a NovaTek lo que necesitas en tu idioma preferido. Revisa el resultado, guárdalo y continúa.
Add your business|Ajoutez votre entreprise|Ajoute biznis ou|Añade tu negocio
Set up your company, customers, and catalog.|Configurez votre entreprise, vos clients et votre catalogue.|Mete konpayi ou, kliyan ou ak katalòg ou an plas.|Configura tu empresa, clientes y catálogo.
Choose a task|Choisissez une tâche|Chwazi yon travay|Elige una tarea
Create an order, quote, invoice, or expense.|Créez une commande, un devis, une facture ou une dépense.|Kreye yon kòmand, devi, fakti oswa depans.|Crea un pedido, cotización, factura o gasto.
Let NovaTek help|Laissez NovaTek vous aider|Kite NovaTek ede ou|Deja que NovaTek te ayude
Use AI to work faster and stay organized.|Utilisez l’IA pour travailler plus vite et rester organisé.|Sèvi ak IA pou travay pi vit epi rete òganize.|Usa IA para trabajar más rápido y mantenerte organizado.
Ready to see what your business can do?|Prêt à découvrir le potentiel de votre entreprise ?|Pare pou wè sa biznis ou kapab fè?|¿Listo para descubrir el potencial de tu negocio?
Explore the live interactive platform or contact our team in West Palm Beach, Florida.|Explorez la plateforme interactive en ligne ou contactez notre équipe à West Palm Beach, Floride.|Eksplore platfòm entèaktif la oswa kontakte ekip nou nan West Palm Beach, Florid.|Explora la plataforma interactiva en línea o contacta a nuestro equipo en West Palm Beach, Florida.
Start your 7-day free trial.|Commencez votre essai gratuit de 7 jours.|Kòmanse esè gratis ou pandan 7 jou.|Empieza tu prueba gratis de 7 días.
Create my business|Créer mon entreprise|Kreye biznis mwen|Crear mi negocio
Contact us today|Contactez-nous|Kontakte nou jodi a|Contáctanos hoy
Smart technology for growing businesses.|Une technologie intelligente pour les entreprises en croissance.|Teknoloji entèlijan pou biznis k ap grandi.|Tecnología inteligente para negocios en crecimiento.`;
rows.split('\n').forEach(row=>{const [en,fr,ht,es]=row.split('|');translations[en]={en,fr,ht,es}});
window.nvUiDictionary=Object.assign(window.nvUiDictionary||{},translations);
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelector('.workspace-menu').open=false});document.addEventListener('click',e=>{if(!e.target.closest('.workspace-menu'))document.querySelector('.workspace-menu').open=false});
