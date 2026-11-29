// Curated service templates. Official directories remain the source for editions and availability.
const industryLibrary=[];
function libraryGroup(industry,category,entries,source='',type='Service'){entries.split('\n').filter(Boolean).forEach(row=>{const [code,...title]=row.split('|');industryLibrary.push({key:industry+':'+code,industry,category,code,name:title.join('|')||code,source,type})})}
const irsDirectory='https://www.irs.gov/forms-instructions';
libraryGroup('Tax preparation','Individual returns',`1040|U.S. Individual Income Tax Return
1040-SR|U.S. Tax Return for Seniors
1040-NR|U.S. Nonresident Alien Income Tax Return
1040-X|Amended U.S. Individual Income Tax Return
1040-ES|Estimated Tax for Individuals
4868|Application for Automatic Extension of Time to File U.S. Individual Income Tax Return`,irsDirectory);
libraryGroup('Tax preparation','Individual schedules',`Schedule 1|Additional Income and Adjustments to Income
Schedule 1-A|Additional Deductions
Schedule 2|Additional Taxes
Schedule 3|Additional Credits and Payments
Schedule A|Itemized Deductions
Schedule B|Interest and Ordinary Dividends
Schedule C|Profit or Loss From Business
Schedule D|Capital Gains and Losses
Schedule E|Supplemental Income and Loss
Schedule F|Profit or Loss From Farming
Schedule H|Household Employment Taxes
Schedule SE|Self-Employment Tax
Schedule EIC|Earned Income Credit
Schedule 8812|Credits for Qualifying Children and Other Dependents`,irsDirectory);
libraryGroup('Tax preparation','Credits, deductions & investments',`2441|Child and Dependent Care Expenses
8863|Education Credits
8962|Premium Tax Credit
8889|Health Savings Accounts (HSAs)
8606|Nondeductible IRAs
5329|Additional Taxes on Qualified Plans and Other Tax-Favored Accounts
8949|Sales and Other Dispositions of Capital Assets
4562|Depreciation and Amortization
8829|Expenses for Business Use of Your Home
8995|Qualified Business Income Deduction Simplified Computation
8995-A|Qualified Business Income Deduction
1116|Foreign Tax Credit
2555|Foreign Earned Income
8938|Statement of Specified Foreign Financial Assets`,irsDirectory);
libraryGroup('Tax preparation','Business & nonprofit returns',`1065|U.S. Return of Partnership Income
K-1 (1065)|Partner's Share of Income, Deductions, Credits, etc.
1120|U.S. Corporation Income Tax Return
1120-S|U.S. Income Tax Return for an S Corporation
K-1 (1120-S)|Shareholder's Share of Income, Deductions, Credits, etc.
1041|U.S. Income Tax Return for Estates and Trusts
K-1 (1041)|Beneficiary's Share of Income, Deductions, Credits, etc.
990|Return of Organization Exempt From Income Tax
990-EZ|Short Form Return of Organization Exempt From Income Tax
990-N|Electronic Notice (e-Postcard)
7004|Application for Automatic Extension of Time to File Certain Business Income Tax, Information, and Other Returns
2553|Election by a Small Business Corporation
8832|Entity Classification Election
SS-4|Application for Employer Identification Number`,irsDirectory);
libraryGroup('Tax preparation','Payroll & information returns',`941|Employer's Quarterly Federal Tax Return
941-X|Adjusted Employer's Quarterly Federal Tax Return or Claim for Refund
940|Employer's Annual Federal Unemployment (FUTA) Tax Return
944|Employer's Annual Federal Tax Return
W-2|Wage and Tax Statement
W-3|Transmittal of Wage and Tax Statements
W-4|Employee's Withholding Certificate
W-9|Request for Taxpayer Identification Number and Certification
1099-NEC|Nonemployee Compensation
1099-MISC|Miscellaneous Information
1099-INT|Interest Income
1099-DIV|Dividends and Distributions
1099-B|Proceeds From Broker and Barter Exchange Transactions
1099-R|Distributions From Pensions, Annuities, Retirement or Profit-Sharing Plans, IRAs, Insurance Contracts, etc.
1099-K|Payment Card and Third Party Network Transactions
1099-S|Proceeds From Real Estate Transactions
1099-C|Cancellation of Debt
1096|Annual Summary and Transmittal of U.S. Information Returns
1098|Mortgage Interest Statement
1098-T|Tuition Statement
1095-A|Health Insurance Marketplace Statement`,irsDirectory);
libraryGroup('Tax preparation','Authorizations & taxpayer support',`W-7|Application for IRS Individual Taxpayer Identification Number
2848|Power of Attorney and Declaration of Representative
8821|Tax Information Authorization
8879|IRS e-file Signature Authorization
8867|Paid Preparer's Due Diligence Checklist
4506-T|Request for Transcript of Tax Return
9465|Installment Agreement Request
3911|Taxpayer Statement Regarding Refund
8822|Change of Address
8822-B|Change of Address or Responsible Party — Business`,irsDirectory);
libraryGroup('Tax preparation','Additional services',`Tax organizer|Client intake and document organization
State individual return|State individual income tax preparation
State business return|State business income tax preparation
Sales tax return|State and local sales tax reporting
Local tax return|Local income or business tax preparation
Bookkeeping cleanup|Year-end bookkeeping reconciliation
Tax planning|Estimated tax and planning consultation
Notice response|Tax notice document preparation
Prior-year return|Prior-year return preparation
Tax document review|Review client-provided tax statements`);
const uscisDirectory='https://www.uscis.gov/forms/all-forms';
libraryGroup('Immigration services','Family & permanent residency',`I-90|Application to Replace Permanent Resident Card (Green Card)
I-130|Petition for Alien Relative
I-130A|Supplemental Information for Spouse Beneficiary
I-129F|Petition for Alien Fiancé(e)
I-485|Application to Register Permanent Residence or Adjust Status
I-751|Petition to Remove Conditions on Residence
I-864|Affidavit of Support Under Section 213A of the INA
I-864A|Contract Between Sponsor and Household Member
I-864EZ|Affidavit of Support Under Section 213A of the INA
I-693|Report of Immigration Medical Examination and Vaccination Record
I-824|Application for Action on an Approved Application or Petition`,uscisDirectory);
libraryGroup('Immigration services','Employment & travel',`I-9|Employment Eligibility Verification
I-129|Petition for a Nonimmigrant Worker
I-140|Immigrant Petition for Alien Workers
I-765|Application for Employment Authorization
I-907|Request for Premium Processing Service
I-131|Application for Travel Documents, Parole Documents, and Arrival/Departure Records
I-131A|Application for Carrier Documentation
I-539|Application to Extend/Change Nonimmigrant Status
I-539A|Supplemental Information for Application to Extend/Change Nonimmigrant Status
I-102|Application for Replacement/Initial Nonimmigrant Arrival-Departure Document`,uscisDirectory);
libraryGroup('Immigration services','Humanitarian & special status',`I-589|Application for Asylum and for Withholding of Removal
I-821|Application for Temporary Protected Status
I-821D|Consideration of Deferred Action for Childhood Arrivals
I-918|Petition for U Nonimmigrant Status
I-914|Application for T Nonimmigrant Status
I-881|Application for Suspension of Deportation or Special Rule Cancellation of Removal
I-360|Petition for Amerasian, Widow(er), or Special Immigrant
I-730|Refugee/Asylee Relative Petition
I-912|Request for Fee Waiver
I-601|Application for Waiver of Grounds of Inadmissibility
I-601A|Application for Provisional Unlawful Presence Waiver
I-212|Application for Permission to Reapply for Admission into the United States After Deportation or Removal`,uscisDirectory);
libraryGroup('Immigration services','Citizenship & naturalization',`N-400|Application for Naturalization
N-336|Request for a Hearing on a Decision in Naturalization Proceedings
N-565|Application for Replacement Naturalization/Citizenship Document
N-600|Application for Certificate of Citizenship
N-600K|Application for Citizenship and Issuance of Certificate Under Section 322
N-648|Medical Certification for Disability Exceptions
N-470|Application to Preserve Residence for Naturalization Purposes`,uscisDirectory);
libraryGroup('Immigration services','Records & case support',`AR-11|Alien's Change of Address Card
G-28|Notice of Entry of Appearance as Attorney or Accredited Representative
G-1145|E-Notification of Application/Petition Acceptance
G-639|Freedom of Information/Privacy Act Request
I-290B|Notice of Appeal or Motion`,uscisDirectory);
libraryGroup('Immigration services','State Department visa forms',`DS-160|Online Nonimmigrant Visa Application
DS-260|Immigrant Visa and Alien Registration Application
DS-261|Choice of Address and Agent
DS-117|Application to Determine Returning Resident Status
DS-156E|Nonimmigrant Treaty Trader / Investor Application
DS-158|Contact Information and Work History for Nonimmigrant Visa Applicant
DS-1648|Online Application for A, G, and NATO Visas
DS-3035|J-1 Visa Waiver Recommendation Application`, 'https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/forms.html');
libraryGroup('Immigration services','Additional services',`Intake consultation|Client intake consultation
Document organization|Supporting document organization
Translation coordination|Document translation coordination
Case tracking|Case status tracking and reminders
Appointment preparation|Appointment document preparation
Mailing service|Application package mailing service`);
const otherIndustryMenus={
 'Health & life insurance':['General sales introduction','Public product information session','Business contact follow-up','Sales meeting coordination','General customer service','Agency business administration'],
 'Business startup services':['Business discovery consultation','Business plan development','LLC formation assistance','Corporation formation assistance','DBA registration assistance','EIN application assistance','Registered agent coordination','Operating agreement coordination','Business license research','Permit application assistance','Business bank account preparation','Bookkeeping setup','Payroll setup','Sales tax registration assistance','Startup budget preparation','Cash flow planning','Brand identity package','Website setup','Business email setup','Business credit readiness','Annual report assistance','Compliance calendar setup','Market research','Pitch deck preparation'],
 Retail:['Apparel','Footwear','Fashion accessories','Beauty products','Personal care products','Household essentials','Cleaning supplies','Packaged groceries','Beverages','Office stationery','Phone accessories','Computer accessories','Small appliances','Home décor','Gift cards','Gift wrapping','Local delivery','Product installation','Extended support service','Special order service'],
 Services:['Initial consultation','Hourly consulting','Project planning','Document preparation','Translation coordination','Professional training','Virtual assistance','Bookkeeping service','Administrative support','Cleaning service','Maintenance visit','Repair assessment','On-site service','Remote support','Monthly service plan','Annual service plan','Event coordination','Design service','Marketing consultation','Customer onboarding'],
 IT:['IT needs assessment','Computer setup','Workstation repair','Network installation','Wi-Fi setup','Cybersecurity assessment','Data backup setup','Data recovery assessment','Managed IT support','Help desk support','Cloud migration','Business email setup','Website development','Website maintenance','Software configuration','User training','Server maintenance','Device management','Network monitoring','IT asset audit','Laptop','Desktop workstation','Network router','Network switch'],
 Hospitality:['Standard room night','Deluxe room night','Suite night','Extended stay package','Breakfast package','Lunch service','Dinner service','Beverage service','Conference room rental','Event venue rental','Catering package','Airport transfer','Laundry service','Room service','Tour booking assistance','Spa appointment','Welcome package','Early check-in','Late checkout','Banquet service'],
 Wholesale:['Case of packaged goods','Bulk beverages','Wholesale office supplies','Wholesale cleaning supplies','Bulk packaging materials','Electronics case pack','Apparel case pack','Household goods pallet','Personal care case pack','Restaurant supplies','Warehouse handling','Pallet preparation','Freight coordination','Local distribution','Bulk order sourcing','Import document coordination','Inventory storage','Scheduled replenishment','Product labeling','Quality inspection']
};
for(const [industry,items] of Object.entries(otherIndustryMenus))libraryGroup(industry,'Products & services',items.map((name,i)=>`${industry==='Health & life insurance'?'HEA-SALES':industry.slice(0,3).toUpperCase()}-${i+1}|${name}`).join('\n'),'',['Retail','Wholesale'].includes(industry)?'Product':'Service');

// Extended catalog templates; prices are configured by each business.
const extendedCatalog={
  "IT": {
    "Websites & online stores": [
      "Business website design",
      "Landing page design",
      "Online store setup",
      "Website accessibility review",
      "Website performance optimization",
      "Website content migration",
      "Domain and DNS setup",
      "Website analytics setup",
      "Online booking setup",
      "Website care plan"
    ],
    "Automation & AI": [
      "Business workflow assessment",
      "Workflow automation setup",
      "CRM configuration",
      "CRM data migration",
      "AI knowledge base setup",
      "Customer support chatbot setup",
      "Document processing automation",
      "Reporting dashboard setup",
      "Application integration",
      "Automation maintenance"
    ],
    "Security & continuity": [
      "Multi-factor authentication setup",
      "Password manager rollout",
      "Endpoint protection setup",
      "Security awareness training",
      "Backup restoration testing",
      "Disaster recovery planning",
      "Access permissions review",
      "Email security configuration",
      "Device encryption setup",
      "Employee device offboarding"
    ],
    "Hardware|Product": [
      "Business laptop",
      "Desktop monitor",
      "Docking station",
      "Keyboard and mouse kit",
      "Webcam",
      "USB headset",
      "External storage drive",
      "Uninterruptible power supply",
      "Wireless access point",
      "Ethernet cable",
      "Label printer",
      "Receipt printer",
      "Barcode scanner",
      "POS terminal",
      "Network storage device"
    ]
  },
  "Business startup services": {
    "Planning & operations": [
      "Business model workshop",
      "Competitor research",
      "Customer research",
      "Pricing strategy workshop",
      "Service menu development",
      "Operating procedures documentation",
      "Vendor sourcing",
      "Supplier comparison",
      "Launch checklist preparation",
      "Business location research",
      "Operations workflow design",
      "Customer onboarding process setup"
    ],
    "Brand & marketing": [
      "Logo design",
      "Brand guidelines",
      "Business card design",
      "Brochure design",
      "Company profile writing",
      "Social media account setup",
      "Content calendar planning",
      "Email newsletter setup",
      "Lead capture form setup",
      "Product photography coordination",
      "Launch campaign planning",
      "Local business listing setup"
    ],
    "Business administration": [
      "Business records organization",
      "Renewal reminder setup",
      "Client agreement coordination",
      "Quote and invoice template setup",
      "Expense tracking setup",
      "Payment collection workflow setup",
      "Recruitment process setup",
      "Employee onboarding checklist",
      "Business mailing address coordination",
      "Professional advisor referral coordination"
    ]
  },
  "Services": {
    "Administrative & document support": [
      "Data entry",
      "Spreadsheet cleanup",
      "Document formatting",
      "Presentation preparation",
      "PDF conversion and organization",
      "Meeting minutes preparation",
      "Appointment scheduling",
      "Inbox organization",
      "Travel itinerary coordination",
      "Records digitization",
      "Resume formatting",
      "Application document organization"
    ],
    "Creative & marketing": [
      "Copywriting",
      "Proofreading",
      "Graphic design",
      "Social media content creation",
      "Social media scheduling",
      "Video editing",
      "Podcast editing",
      "YouTube channel setup",
      "YouTube video production",
      "Thumbnail design",
      "Caption and subtitle preparation",
      "Newsletter production",
      "Website content writing",
      "Photography session"
    ],
    "Property & practical services": [
      "Residential cleaning",
      "Commercial cleaning",
      "Move-in cleaning",
      "Move-out cleaning",
      "Window cleaning",
      "Carpet cleaning",
      "Furniture assembly",
      "Lawn maintenance",
      "Garden maintenance",
      "Pressure washing",
      "Home organization",
      "Moving assistance",
      "Pickup and delivery",
      "Equipment inspection coordination"
    ],
    "Training & events": [
      "One-to-one coaching session",
      "Group workshop",
      "Staff onboarding training",
      "Software training",
      "Customer service training",
      "Event setup",
      "Event registration support",
      "Event teardown",
      "Project coordination",
      "Monthly administrative retainer"
    ]
  },
  "Retail": {
    "Clothing & accessories|Product": [
      "T-shirt",
      "Polo shirt",
      "Dress shirt",
      "Trousers",
      "Jeans",
      "Dress",
      "Jacket",
      "Work uniform",
      "Children’s clothing",
      "Socks",
      "Hat",
      "Belt",
      "Handbag",
      "Backpack",
      "Wallet",
      "Sunglasses"
    ],
    "Home & kitchen|Product": [
      "Bed linen set",
      "Bath towel set",
      "Pillow",
      "Curtain panel",
      "Storage container",
      "Laundry basket",
      "Cookware set",
      "Dinnerware set",
      "Drinkware set",
      "Kitchen utensils",
      "Food storage containers",
      "Desk lamp",
      "Wall clock",
      "Waste bin"
    ],
    "Personal care & household|Product": [
      "Shampoo",
      "Conditioner",
      "Body wash",
      "Hand soap",
      "Body lotion",
      "Toothbrush",
      "Toothpaste",
      "Deodorant",
      "Laundry detergent",
      "Dishwashing liquid",
      "Household cleaner",
      "Paper towels",
      "Toilet tissue",
      "Trash bags"
    ],
    "Electronics & stationery|Product": [
      "Phone case",
      "Screen protector",
      "Charging cable",
      "USB charger",
      "Power bank",
      "Bluetooth speaker",
      "Earbuds",
      "Memory card",
      "Notebook",
      "Pens",
      "Printer paper",
      "File folders",
      "Shipping labels",
      "Packing tape"
    ],
    "Customer services": [
      "Click-and-collect pickup",
      "Curbside pickup",
      "Gift packaging",
      "Product assembly",
      "Product customization",
      "Order delivery coordination",
      "Return pickup coordination",
      "Personal shopping appointment"
    ]
  },
  "Wholesale": {
    "Food service & packaging|Product": [
      "Takeaway container case",
      "Paper cup case",
      "Disposable cutlery case",
      "Food storage bag case",
      "Paper bag bundle",
      "Shipping carton bundle",
      "Stretch wrap roll",
      "Bubble wrap roll",
      "Shipping label roll",
      "Packing tape case",
      "Restaurant napkin case",
      "Food service glove case"
    ],
    "Business supplies|Product": [
      "Copy paper carton",
      "Thermal paper carton",
      "Toner cartridge multipack",
      "Cleaning cloth case",
      "Trash liner case",
      "Laundry detergent case",
      "Hand soap case",
      "Personal care assortment case",
      "Hotel linen bundle",
      "Workwear assortment",
      "Retail display rack",
      "Warehouse shelving unit"
    ],
    "Distribution services": [
      "Supplier sourcing",
      "Purchase order consolidation",
      "Container unloading coordination",
      "Receiving and counting",
      "Pick and pack service",
      "Cross-docking coordination",
      "Pallet labeling",
      "Repacking service",
      "Shipment scheduling",
      "Inventory cycle count",
      "Returns processing",
      "Sample order preparation",
      "Distributor onboarding",
      "Recurring stock replenishment"
    ]
  },
  "Hospitality": {
    "Accommodation & guest services": [
      "Single room night",
      "Twin room night",
      "Family room night",
      "Accessible room booking",
      "Connecting room booking",
      "Weekly stay package",
      "Monthly stay package",
      "Group accommodation package",
      "Honeymoon package",
      "Business traveler package",
      "Luggage storage",
      "Additional housekeeping",
      "Turndown service",
      "Guest transport coordination",
      "Concierge service"
    ],
    "Dining & events": [
      "Continental breakfast",
      "Buffet breakfast",
      "Packed lunch",
      "Private dining booking",
      "Afternoon tea service",
      "Coffee break package",
      "Wedding reception package",
      "Corporate meeting package",
      "Birthday event package",
      "Audio-visual equipment rental",
      "Table and chair rental",
      "Event decoration coordination",
      "Buffet catering",
      "Plated meal catering",
      "Outdoor catering setup"
    ],
    "Guest products|Product": [
      "Welcome snack basket",
      "Bottled water pack",
      "Toiletry kit",
      "Slippers",
      "Bathrobe",
      "Souvenir mug",
      "Local gift basket",
      "Travel accessory kit"
    ]
  },
  "Immigration services": {
    "Administrative document support": [
      "Client-provided document checklist organization",
      "Identity document copy organization",
      "Civil record copy organization",
      "Client-selected application packet assembly",
      "Client-provided information transcription",
      "Document scanning",
      "Document indexing",
      "Document pagination",
      "Supporting exhibit labeling",
      "Client document inventory",
      "Duplicate packet preparation",
      "Digital document organization"
    ],
    "Coordination & follow-up": [
      "Translation provider referral",
      "Translation delivery coordination",
      "Interpreter appointment coordination",
      "Notary appointment coordination",
      "Attorney consultation scheduling",
      "Accredited representative referral coordination",
      "Client-directed appointment reminders",
      "Delivery tracking",
      "Mail receipt organization",
      "Client-provided notice organization",
      "Administrative case timeline tracking",
      "Client records handover"
    ]
  },
  "Tax preparation": {
    "Records & preparation support": [
      "Annual tax intake meeting",
      "Income document organization",
      "Expense receipt organization",
      "Missing document checklist",
      "Charitable donation record organization",
      "Education expense record organization",
      "Rental property income organization",
      "Rental property expense organization",
      "Self-employment income reconciliation",
      "Business mileage log organization",
      "Asset purchase record organization",
      "Estimated payment record reconciliation"
    ],
    "Bookkeeping & reporting support": [
      "Monthly bookkeeping",
      "Quarterly bookkeeping review",
      "Bank transaction reconciliation",
      "Credit card reconciliation",
      "Accounts receivable review",
      "Accounts payable review",
      "Payroll record reconciliation",
      "Contractor payment summary",
      "Year-end financial statement preparation",
      "Prior-year records cleanup",
      "Tax preparer handover package",
      "Tax deadline calendar setup"
    ]
  },
  "Health & life insurance": {
    "Agency sales administration": [
      "General inquiry routing",
      "Licensed agent appointment scheduling",
      "Public brochure delivery",
      "Public product webinar coordination",
      "General sales follow-up scheduling",
      "Business contact record maintenance",
      "Agency service directory setup",
      "Agency website content coordination",
      "Public FAQ preparation",
      "Agency newsletter preparation",
      "Marketing event registration",
      "Agency outreach calendar setup",
      "Business referral coordination",
      "Customer feedback collection",
      "Agency staff scheduling",
      "Agency training coordination",
      "Sales activity reporting",
      "Agency onboarding administration"
    ]
  },
  "Construction & trades": {
    "Planning & coordination": [
      "Site visit coordination",
      "Project estimate preparation",
      "Construction schedule preparation",
      "Material sourcing",
      "Subcontractor coordination",
      "Permit submission coordination",
      "Progress reporting",
      "Project handover documentation"
    ],
    "Installation & maintenance": [
      "Interior painting",
      "Exterior painting",
      "Drywall installation",
      "Flooring installation",
      "Tile installation",
      "Cabinet installation",
      "Door installation",
      "Fence installation",
      "Gutter cleaning",
      "Deck maintenance",
      "Plumbing service appointment",
      "Electrical service appointment",
      "HVAC maintenance appointment",
      "Roof inspection appointment"
    ],
    "Building supplies|Product": [
      "Lumber",
      "Plywood sheet",
      "Drywall board",
      "Cement bag",
      "Concrete block",
      "Interior paint",
      "Exterior paint",
      "Floor tile",
      "Grout",
      "Sealant",
      "Fastener assortment",
      "Safety helmet"
    ]
  },
  "Automotive": {
    "Vehicle services": [
      "Oil change",
      "Tire rotation",
      "Wheel alignment",
      "Tire installation",
      "Battery replacement",
      "Brake inspection",
      "Vehicle diagnostic assessment",
      "Air filter replacement",
      "Windshield repair coordination",
      "Fleet maintenance scheduling",
      "Pre-purchase inspection coordination",
      "Roadside assistance coordination"
    ],
    "Detailing": [
      "Exterior vehicle wash",
      "Interior vehicle cleaning",
      "Full vehicle detailing",
      "Upholstery cleaning",
      "Paint polishing",
      "Headlight restoration",
      "Engine bay cleaning",
      "Fleet washing"
    ],
    "Parts & accessories|Product": [
      "Vehicle battery",
      "Engine oil",
      "Oil filter",
      "Air filter",
      "Wiper blade",
      "Floor mat set",
      "Car phone mount",
      "Tire inflator",
      "Jumper cable set",
      "Vehicle cleaning kit"
    ]
  },
  "Education & training": {
    "Learning services": [
      "Individual tutoring",
      "Group tutoring",
      "Homework support",
      "Exam preparation",
      "Language lesson",
      "Conversation practice",
      "Digital literacy class",
      "Spreadsheet training",
      "Presentation skills training",
      "Career coaching",
      "Study skills workshop",
      "Curriculum planning",
      "Course content development",
      "Online course setup",
      "Learning platform administration",
      "Workshop facilitation"
    ],
    "Learning materials|Product": [
      "Workbook",
      "Study guide",
      "Flashcard set",
      "Classroom stationery kit",
      "Training manual",
      "Recorded course license",
      "Practice exercise pack",
      "Teacher resource pack"
    ]
  },
  "Logistics & transportation": {
    "Transportation": [
      "Local courier delivery",
      "Same-day parcel delivery",
      "Scheduled parcel delivery",
      "Business document delivery",
      "Furniture delivery",
      "Airport transfer booking",
      "Corporate shuttle coordination",
      "Freight booking coordination",
      "Last-mile delivery",
      "Reverse logistics coordination",
      "Moving truck booking",
      "Route planning"
    ],
    "Warehousing & fulfillment": [
      "Goods receiving",
      "Order picking",
      "Order packing",
      "Inventory count",
      "Pallet storage",
      "Carton storage",
      "Returns inspection",
      "Product kitting",
      "Shipment consolidation",
      "Packing list preparation",
      "Delivery confirmation reporting",
      "Seasonal fulfillment support"
    ]
  },
  "Agriculture & gardening": {
    "Growing & grounds services": [
      "Garden planning",
      "Planting service",
      "Pruning",
      "Mulching",
      "Compost application",
      "Irrigation setup",
      "Irrigation maintenance",
      "Harvest assistance",
      "Produce packing",
      "Farm equipment maintenance coordination",
      "Greenhouse setup coordination",
      "Soil testing coordination"
    ],
    "Garden supplies|Product": [
      "Vegetable seeds",
      "Herb seeds",
      "Seedling tray",
      "Potted herb",
      "Fruit tree seedling",
      "Potting soil",
      "Compost",
      "Mulch",
      "Garden pot",
      "Watering can",
      "Garden hose",
      "Pruning shears",
      "Garden gloves",
      "Plant support stake"
    ]
  },
  "Beauty & personal care": {
    "Salon & grooming": [
      "Hair consultation",
      "Haircut",
      "Hair wash and styling",
      "Braiding",
      "Hair extension appointment",
      "Hair coloring appointment",
      "Beard trim",
      "Manicure",
      "Pedicure",
      "Nail art",
      "Makeup application",
      "Bridal makeup",
      "Brow grooming",
      "Personal styling consultation"
    ],
    "Beauty supplies|Product": [
      "Hair brush",
      "Comb set",
      "Hair styling gel",
      "Hair conditioner",
      "Hair bonnet",
      "Nail polish",
      "Nail care kit",
      "Makeup brush set",
      "Cosmetic bag",
      "Facial cleanser",
      "Moisturizer",
      "Lip balm"
    ]
  },
  "Media & content production": {
    "Video & audio": [
      "Video concept development",
      "Scriptwriting",
      "Storyboard preparation",
      "Studio filming",
      "On-location filming",
      "Product demonstration video",
      "Explainer video",
      "Interview production",
      "YouTube channel strategy",
      "Short-form video editing",
      "Long-form video editing",
      "Video captioning",
      "Voiceover production",
      "Audio cleanup",
      "Podcast production",
      "Podcast show notes",
      "Livestream production",
      "Video localization coordination"
    ],
    "Publishing & creative assets": [
      "Thumbnail production",
      "Channel banner design",
      "Social media graphics",
      "Episode cover artwork",
      "Content calendar management",
      "Video upload scheduling",
      "Video description writing",
      "Content performance reporting",
      "Digital publication layout",
      "Stock footage sourcing",
      "Music licensing coordination",
      "Brand photography"
    ]
  },
  "Real estate & property services": {
    "Property administration": [
      "Property photography",
      "Listing description preparation",
      "Listing data entry",
      "Property viewing coordination",
      "Open-house event support",
      "Property maintenance scheduling",
      "Move-in checklist preparation",
      "Move-out checklist preparation",
      "Property records organization",
      "Vendor access coordination",
      "Rental inquiry routing",
      "Property condition photo report"
    ],
    "Property presentation": [
      "Home staging consultation",
      "Furniture rental coordination",
      "Virtual staging coordination",
      "Floor plan drafting coordination",
      "Exterior cleanup",
      "Interior decluttering",
      "Vacant property cleaning",
      "Property handover coordination"
    ]
  },
  "Events & entertainment": {
    "Event planning": [
      "Wedding planning",
      "Corporate event planning",
      "Conference coordination",
      "Birthday party planning",
      "Community event coordination",
      "Venue sourcing",
      "Vendor booking coordination",
      "Guest list management",
      "Invitation design",
      "Event registration management",
      "Run-of-show preparation",
      "Event staffing coordination"
    ],
    "Rental & production": [
      "Tent rental",
      "Table rental",
      "Chair rental",
      "Linen rental",
      "Sound system rental",
      "Lighting rental",
      "Projector rental",
      "Stage rental",
      "Photo booth rental",
      "Event signage printing",
      "Balloon decoration",
      "Floral arrangement coordination"
    ]
  },
  "Food & beverage": {
    "Prepared food": [
      "Breakfast meal",
      "Lunch meal",
      "Dinner meal",
      "Family meal package",
      "Meal preparation subscription",
      "Sandwich platter",
      "Salad platter",
      "Pastry box",
      "Custom cake",
      "Dessert platter",
      "Coffee service",
      "Fresh juice service",
      "Party food tray",
      "Office lunch catering"
    ],
    "Packaged products|Product": [
      "Rice · 5 lb bag",
      "Milk · 1 gallon",
      "Eggs · dozen",
      "Fresh apples · bag",
      "Bananas · bunch",
      "Whole wheat bread",
      "Chicken breast · pack",
      "Frozen vegetables",
      "Bottled water · case",
      "Coffee beans",
      "Ground coffee",
      "Tea assortment",
      "Spice blend",
      "Baking mix",
      "Packaged snack",
      "Bottled sauce",
      "Jam jar",
      "Honey jar",
      "Gift food hamper"
    ]
  },
  "Pet services & supplies": {
    "Pet services": [
      "Dog walking",
      "Pet sitting",
      "Pet boarding coordination",
      "Pet grooming",
      "Pet bathing",
      "Pet nail trimming",
      "Pet transport coordination",
      "Pet photography",
      "Basic obedience training",
      "Pet supply delivery"
    ],
    "Pet supplies|Product": [
      "Pet food",
      "Pet treats",
      "Pet collar",
      "Pet leash",
      "Pet bed",
      "Pet carrier",
      "Food bowl",
      "Water bowl",
      "Pet toy",
      "Grooming brush",
      "Litter tray",
      "Pet waste bags"
    ]
  },
  "Fitness & recreation": {
    "Classes & coaching": [
      "Personal training session",
      "Group fitness class",
      "Yoga class",
      "Pilates class",
      "Dance class",
      "Swimming lesson",
      "Sports coaching",
      "Walking group session",
      "Outdoor activity coordination",
      "Fitness program orientation",
      "Recreation event planning",
      "Equipment orientation"
    ],
    "Equipment|Product": [
      "Exercise mat",
      "Resistance band",
      "Dumbbell",
      "Jump rope",
      "Foam roller",
      "Water bottle",
      "Gym towel",
      "Yoga block",
      "Fitness ball",
      "Sports bag"
    ]
  },
  "Nonprofit & community organizations": {
    "Program administration": [
      "Volunteer registration setup",
      "Volunteer scheduling",
      "Community event coordination",
      "Program participant onboarding",
      "Donation record organization",
      "Donor communication preparation",
      "Fundraising event planning",
      "Grant document organization",
      "Program reporting",
      "Impact report design",
      "Community survey setup",
      "Resource directory development",
      "Workshop coordination",
      "Newsletter production",
      "Board meeting coordination",
      "Membership administration"
    ]
  },
  "Manufacturing & fabrication": {
    "Production support": [
      "Prototype coordination",
      "Production planning",
      "Materials sourcing",
      "Assembly service",
      "Product finishing",
      "Packaging design coordination",
      "Quality inspection",
      "Batch labeling",
      "Equipment maintenance scheduling",
      "Production records management",
      "Supplier documentation organization",
      "Custom fabrication quotation",
      "Sample production",
      "Order fulfillment coordination"
    ],
    "Workshop supplies|Product": [
      "Protective eyewear",
      "Work gloves",
      "Measuring tape",
      "Storage bin",
      "Tool organizer",
      "Abrasive sheet",
      "Adhesive",
      "Shipping crate"
    ]
  },
  "Travel & tourism": {
    "Travel coordination": [
      "Travel planning consultation",
      "Itinerary preparation",
      "Hotel booking coordination",
      "Group travel coordination",
      "Tour booking",
      "Airport pickup coordination",
      "Local excursion planning",
      "Business travel coordination",
      "Travel document checklist organization",
      "Conference travel planning",
      "Cruise booking coordination",
      "Accessible travel coordination"
    ],
    "Travel products|Product": [
      "Luggage tag",
      "Travel organizer",
      "Packing cube set",
      "Travel pillow",
      "Travel adapter",
      "Passport cover",
      "Daypack",
      "Reusable luggage strap"
    ]
  }
};
for(const [industry,groups] of Object.entries(extendedCatalog))for(const [group,names] of Object.entries(groups)){const [category,kind='Service']=group.split('|');for(const name of names){if(industryLibrary.some(x=>x.industry===industry&&x.name.toLowerCase()===name.toLowerCase()))continue;const code='EXT-'+(industry+'-'+category+'-'+name).toUpperCase().replace(/[^A-Z0-9]+/g,'-');industryLibrary.push({key:industry+':'+code,industry,category,code,name,source:'',type:kind})}}
let catalogIndustry='All industries';
let catalogView='mine',libraryCategory='All',librarySearch='';
function ensureIndustryCatalog(){if(!window.nvDemoOnly)return 0;for(const p of state.products)if(p.industry==='Health & life insurance'&&((p.libraryKey&&!p.sku?.startsWith('HEA-SALES-')&&!p.sku?.startsWith('EXT-HEALTH-LIFE-INSURANCE-'))||['Coverage needs consultation','Benefits review service'].includes(p.name)))p.launchExcluded=true;let added=0;for(const x of industryLibrary.filter(x=>state.industry==='Multi-Services Company'||x.industry===state.industry)){if(state.products.some(p=>p.libraryKey===x.key))continue;state.products.push({id:'library:'+x.key,libraryKey:x.key,name:x.code.startsWith('EXT-')?x.name:x.code+' · '+x.name,industry:x.industry,category:x.category,source:x.source,type:x.type,sku:x.code,price:0,cost:0,stock:0,barcode:'',priceConfigured:false});added++}return added}
function catalogWorkspace(){const entries=industryLibrary.filter(x=>typeof nvCategoryProduct!=='function'||nvCategoryProduct({...x,libraryKey:x.key})).filter(x=>catalogIndustry==='All industries'||x.industry===catalogIndustry);const categories=[...new Set(entries.map(x=>x.category))];const visible=entries.filter(x=>(libraryCategory==='All'||x.category===libraryCategory)&&`${x.code} ${x.name} ${x.category}`.toLowerCase().includes(librarySearch.toLowerCase()));return head('Products & services','Build your catalog from industry templates, then set your own prices.',btn('Deleted items','deleted-products')+btn('Scan / photo / upload','catalog-import')+btn('+ Custom product / service','new-product','primary'))+`<div class="form-grid"><label class="field">Browse industry<select id="catalog-industry">${['All industries',...(typeof nvMenu==='function'?nvMenu().selected:packageIndustries())].map(x=>`<option value="${esc(x)}" ${x===catalogIndustry?'selected':''}>${esc(x)}</option>`).join('')}</select></label></div><div class="tabs"><button class="${catalogView==='mine'?'active':''}" data-catalog-view="mine">My catalog</button><button class="${catalogView==='library'?'active':''}" data-catalog-view="library">${esc(catalogIndustry)} library · ${entries.length}</button></div>`+(catalogView==='mine'?toolbar('Search catalog, SKU, or barcode…',['Product','Service'])+`<div class="catalog">${state.products.filter(p=>!p.launchExcluded&&!p.deletedAt).filter(p=>typeof nvCategoryProduct!=='function'||nvCategoryProduct(p)).filter(p=>matches(p)&&(catalogIndustry==='All industries'||!p.industry||p.industry===catalogIndustry)).map(p=>`<article class="panel">${badge(p.type,'blue')}<h3>${esc(p.name)}</h3><p class="muted">${esc(p.sku)} · ${esc(p.category||'Custom catalog')}</p><div class="between"><span class="price">${p.priceConfigured===false?'Set your price':money(p.price)}</span><div class="actions">${btn('Edit item','edit-product','small',`data-id="${p.id}"`)}${btn('Delete','delete-product','small',`data-id="${p.id}" aria-label="Delete ${esc(p.name)}"`)}</div></div></article>`).join('')||'<div class="empty">Choose items from the industry library to get started.</div>'}</div>`:`<section class="panel"><div class="form-grid"><label class="field">Search forms, products or services<input id="library-search" value="${esc(librarySearch)}" placeholder="Form number or service name"></label><label class="field">Category<select id="library-category">${['All',...categories].map(c=>`<option ${c===libraryCategory?'selected':''}>${esc(c)}</option>`).join('')}</select></label></div><p class="muted">${visible.length} templates · Add only the services you offer. Set your service price when adding. Government fees are separate. This is a curated library; use the official directory for current forms and editions.</p>${state.industry==='Tax preparation'?'<p>State and local forms vary by jurisdiction. Add the state, form number, and tax year as custom services.</p>':''}</section><div class="catalog">${visible.map(x=>{const added=state.products.some(p=>p.libraryKey===x.key);return `<article class="panel"><small>${esc(x.category)}</small><h3>${esc(x.code.startsWith('EXT-')?x.name:x.code)}</h3><p>${esc(x.name)}</p>${x.source?`<p><a href="${esc(x.source)}" target="_blank" rel="noopener noreferrer">Official forms directory ↗</a></p>`:''}<button class="btn ${added?'':'primary'}" data-library-key="${esc(x.key)}" ${added?'disabled':''}>${added?'Added to catalog':'+ Add to my catalog'}</button></article>`}).join('')||'<div class="empty">No matches. Add a custom product or service.</div>'}</div>`)}
document.addEventListener('click',e=>{const view=e.target.closest('[data-catalog-view]');if(view){catalogView=view.dataset.catalogView;libraryCategory='All';renderPage()}const add=e.target.closest('[data-library-key]');if(add){const x=industryLibrary.find(x=>x.key===add.dataset.libraryKey);if(!x||state.products.some(p=>p.libraryKey===x.key))return;productForm({name:x.code.startsWith('EXT-')?x.name:x.code+' · '+x.name,type:x.type,sku:x.code,industry:x.industry,category:x.category,libraryKey:x.key,source:x.source})}});
document.addEventListener('input',e=>{if(e.target.id==='library-search'){const pos=e.target.selectionStart;librarySearch=e.target.value;renderPage();const input=$('#library-search');input.focus();input.setSelectionRange(pos,pos)}});
document.addEventListener('change',e=>{if(e.target.id==='library-category'){libraryCategory=e.target.value;renderPage()}});

function deleteProduct(id){const p=state.products.find(x=>x.id===id);if(!p||p.deletedAt)return;if(p.type==='Product'&&Number(p.stock)!==0){modal('Adjust stock before deleting',`<p>${esc(p.name)} still has ${esc(p.stock)} units recorded. Review and adjust its stock in Inventory before deleting so inventory value is preserved.</p>`);return}modal('Delete product or service?',`<p>Delete <strong>${esc(p.name)}</strong> from your active catalog?</p><p>It will no longer appear in new quote and invoice selections. Existing documents remain unchanged. You can restore it from Deleted items.</p>`,()=>{p.deletedAt=new Date().toISOString();save();close();renderPage();toast('Item deleted. Restore it from Deleted items.');},'Delete item')}
function deletedProducts(){const items=state.products.filter(p=>p.deletedAt&&(!p.industry||p.industry===state.industry));modal('Deleted products & services',items.map(p=>`<div class="todo"><span style="flex:1">${esc(p.name)}</span>${btn('Restore','restore-product','small',`type="button" data-id="${p.id}"`)}</div>`).join('')||'<p>No deleted items for this industry.</p>')}
function restoreProduct(id){const p=state.products.find(x=>x.id===id);if(!p)return;delete p.deletedAt;save();renderPage();deletedProducts();toast('Item restored')}

function catalogItemDetails(p){const categories=[...new Set(['Custom catalog',p.category,...industryLibrary.map(x=>x.category)].filter(Boolean))].sort();return '<h3>'+t('Industry and category')+'</h3><div class="form-grid">'+selectField('Industry','productIndustry',packageIndustries(),p.industry||state.industry)+window.IndustryConfig.categoryFields(p.industry||state.industry,p.category||'')+'</div><h3>'+t('Scope and delivery')+'</h3><div class="form-grid">'+selectField('Scope','scopeType',packageChoices.scopeType,p.scopeType||packageChoices.scopeType[0])+selectField('Deliverables','deliverables',packageChoices.deliverables,p.deliverables||packageChoices.deliverables[0])+field('Planned start date','start',p.start||'','date')+field('Target completion date','completion',p.completion||'','date')+field('Pickup date (if applicable)','pickup',p.pickup||'','date')+selectField('Exclusions','exclusions',packageChoices.exclusions,p.exclusions||packageChoices.exclusions[0])+'</div><label class="field">'+t('Scope and deliverable details')+'<textarea name="scopeDetails" rows="3">'+esc(p.scopeDetails||p.scope||'')+'</textarea></label><h3>'+t('Additional reviewed terms')+'</h3>'+selectField('Additional terms','reviewedTerms',packageChoices.reviewedTerms,p.reviewedTerms||(p.customTerms?'Additional terms provided below':'No additional terms'))+'<label class="field">'+t('Reviewed terms or addendum details')+'<textarea name="termsDetails" rows="3">'+esc(p.termsDetails||p.customTerms||'')+'</textarea></label>'}
document.addEventListener('change',e=>{if(e.target.id==='catalog-industry'){catalogIndustry=e.target.value;libraryCategory='All';renderPage()}});

// Administrative B2B offerings only: no patient care, clinical records or claims.
libraryGroup('Healthcare','Healthcare education & consulting',`HC-ADMIN-01|Practice operations consultation
HC-ADMIN-02|Professional training workshop
HC-ADMIN-03|Business process review
HC-ADMIN-04|Staff orientation workshop`);
libraryGroup('Healthcare','Healthcare staffing & recruitment',`HC-ADMIN-05|Staffing business consultation
HC-ADMIN-06|Recruitment campaign planning
HC-ADMIN-07|Professional networking event coordination`);
libraryGroup('Healthcare','Clinics & professional practices',`HC-ADMIN-08|Office supply coordination
HC-ADMIN-09|Vendor contract administration
HC-ADMIN-10|Facility maintenance coordination
HC-ADMIN-11|Business marketing consultation
HC-ADMIN-12|Equipment maintenance coordination`);

libraryGroup('Churches & faith organizations','Community outreach',`CH-01|Community event coordination
CH-02|Volunteer orientation
CH-03|Outreach project planning
CH-04|Facility rental administration
CH-05|Community workshop
CH-06|Resource distribution coordination`);
libraryGroup('Churches & faith organizations','Religious education',`CH-07|Educational workshop registration
CH-08|Printed study resources
CH-09|Event materials coordination`);

// Category-specific starting points; fees remain unset until reviewed by the business.
libraryGroup("Beauty & personal care","Hair salon","EXT-CATEGORY-HAIR-SALON-0|Hair consultation\nEXT-CATEGORY-HAIR-SALON-1|Haircut\nEXT-CATEGORY-HAIR-SALON-2|Hair wash and styling\nEXT-CATEGORY-HAIR-SALON-3|Hair coloring appointment\nEXT-CATEGORY-HAIR-SALON-4|Braiding");
libraryGroup("Beauty & personal care","Barbershop","EXT-CATEGORY-BARBERSHOP-0|Haircut\nEXT-CATEGORY-BARBERSHOP-1|Beard trim\nEXT-CATEGORY-BARBERSHOP-2|Hair wash and styling");
libraryGroup("Beauty & personal care","Nail salon","EXT-CATEGORY-NAIL-SALON-0|Manicure\nEXT-CATEGORY-NAIL-SALON-1|Pedicure\nEXT-CATEGORY-NAIL-SALON-2|Nail art");
libraryGroup("Beauty & personal care","Makeup studio","EXT-CATEGORY-MAKEUP-STUDIO-0|Makeup application\nEXT-CATEGORY-MAKEUP-STUDIO-1|Bridal makeup\nEXT-CATEGORY-MAKEUP-STUDIO-2|Makeup consultation");
libraryGroup("Beauty & personal care","Nonmedical beauty studio","EXT-CATEGORY-NONMEDICAL-BEAUTY-STUDIO-0|Brow grooming\nEXT-CATEGORY-NONMEDICAL-BEAUTY-STUDIO-1|Personal styling consultation\nEXT-CATEGORY-NONMEDICAL-BEAUTY-STUDIO-2|Makeup application");
libraryGroup("Healthcare","Independent healthcare professionals","EXT-CATEGORY-INDEPENDENT-HEALTHCARE-PROFESSIONALS-0|Practice administration consultation\nEXT-CATEGORY-INDEPENDENT-HEALTHCARE-PROFESSIONALS-1|Office scheduling setup\nEXT-CATEGORY-INDEPENDENT-HEALTHCARE-PROFESSIONALS-2|Business expense review");
libraryGroup("Healthcare","Dental practices","EXT-CATEGORY-DENTAL-PRACTICES-0|Office supply coordination\nEXT-CATEGORY-DENTAL-PRACTICES-1|Equipment maintenance coordination\nEXT-CATEGORY-DENTAL-PRACTICES-2|Business administration support");
libraryGroup("Healthcare","Therapy & rehabilitation practices","EXT-CATEGORY-THERAPY-REHABILITATION-PRACTICES-0|Business administration support\nEXT-CATEGORY-THERAPY-REHABILITATION-PRACTICES-1|Facility maintenance coordination");
libraryGroup("Healthcare","Home care business administration","EXT-CATEGORY-HOME-CARE-BUSINESS-ADMINISTRATION-0|Staff scheduling coordination\nEXT-CATEGORY-HOME-CARE-BUSINESS-ADMINISTRATION-1|Vendor contract administration");
libraryGroup("Healthcare","Medical equipment & supplies","EXT-CATEGORY-MEDICAL-EQUIPMENT-SUPPLIES-0|Equipment delivery coordination\nEXT-CATEGORY-MEDICAL-EQUIPMENT-SUPPLIES-1|Equipment maintenance coordination");
libraryGroup("Churches & faith organizations","Churches","EXT-CATEGORY-CHURCHES-0|Community event coordination\nEXT-CATEGORY-CHURCHES-1|Volunteer orientation\nEXT-CATEGORY-CHURCHES-2|Facility rental administration");
libraryGroup("Churches & faith organizations","Ministries","EXT-CATEGORY-MINISTRIES-0|Ministry program coordination\nEXT-CATEGORY-MINISTRIES-1|Volunteer orientation");
libraryGroup("Churches & faith organizations","Faith-based community organizations","EXT-CATEGORY-FAITH-BASED-COMMUNITY-ORGANIZATIONS-0|Outreach project planning\nEXT-CATEGORY-FAITH-BASED-COMMUNITY-ORGANIZATIONS-1|Resource distribution coordination");
libraryGroup("Nonprofit & community organizations","Churches","EXT-CATEGORY-CHURCHES-0|Community event coordination\nEXT-CATEGORY-CHURCHES-1|Volunteer orientation\nEXT-CATEGORY-CHURCHES-2|Outreach project planning");
libraryGroup("Other / custom","Custom business","EXT-CATEGORY-CUSTOM-BUSINESS-0|Initial consultation\nEXT-CATEGORY-CUSTOM-BUSINESS-1|Custom service\nEXT-CATEGORY-CUSTOM-BUSINESS-2|Project planning\nEXT-CATEGORY-CUSTOM-BUSINESS-3|Customer support");
libraryGroup("Immigration services","Immigration forms","EXT-CATEGORY-IMMIGRATION-FORMS-0|Client-directed clerical intake\nEXT-CATEGORY-IMMIGRATION-FORMS-1|Client-provided information transcription");
libraryGroup("Construction & trades","Independent construction worker","EXT-TRADE-CONSTRUCTION-0|Site visit & estimate\nEXT-TRADE-CONSTRUCTION-1|General construction labor\nEXT-TRADE-CONSTRUCTION-2|Drywall repair\nEXT-TRADE-CONSTRUCTION-3|Interior painting\nEXT-TRADE-CONSTRUCTION-4|Exterior painting\nEXT-TRADE-CONSTRUCTION-5|Flooring installation\nEXT-TRADE-CONSTRUCTION-6|Tile installation\nEXT-TRADE-CONSTRUCTION-7|Carpentry repair\nEXT-TRADE-CONSTRUCTION-8|Door installation\nEXT-TRADE-CONSTRUCTION-9|Fence repair\nEXT-TRADE-CONSTRUCTION-10|Cleanup & debris removal");
libraryGroup("Agriculture & gardening","Lawn care & grass cutting","EXT-TRADE-LAWN-0|Lawn mowing\nEXT-TRADE-LAWN-1|Edging & trimming\nEXT-TRADE-LAWN-2|Blowing & cleanup\nEXT-TRADE-LAWN-3|Leaf removal\nEXT-TRADE-LAWN-4|Hedge trimming\nEXT-TRADE-LAWN-5|Weeding\nEXT-TRADE-LAWN-6|Mulch installation\nEXT-TRADE-LAWN-7|Yard cleanup\nEXT-TRADE-LAWN-8|Sod installation");
libraryGroup("Construction & trades","Electrician","EXT-TRADE-ELECTRICAL-0|Electrical service call\nEXT-TRADE-ELECTRICAL-1|Troubleshooting visit\nEXT-TRADE-ELECTRICAL-2|Outlet replacement\nEXT-TRADE-ELECTRICAL-3|Switch replacement\nEXT-TRADE-ELECTRICAL-4|Light fixture installation\nEXT-TRADE-ELECTRICAL-5|Ceiling fan installation\nEXT-TRADE-ELECTRICAL-6|Circuit installation\nEXT-TRADE-ELECTRICAL-7|Panel service estimate\nEXT-TRADE-ELECTRICAL-8|Electrical maintenance");
libraryGroup("Automotive","Independent mechanic","EXT-TRADE-MECHANIC-0|Diagnostic appointment\nEXT-TRADE-MECHANIC-1|Oil & filter service\nEXT-TRADE-MECHANIC-2|Brake service\nEXT-TRADE-MECHANIC-3|Battery replacement\nEXT-TRADE-MECHANIC-4|Tire rotation\nEXT-TRADE-MECHANIC-5|Tire replacement\nEXT-TRADE-MECHANIC-6|Fluid service\nEXT-TRADE-MECHANIC-7|Engine repair estimate\nEXT-TRADE-MECHANIC-8|Suspension service\nEXT-TRADE-MECHANIC-9|Routine maintenance");
