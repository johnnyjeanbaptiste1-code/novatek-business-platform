// Public sample businesses. Names and prices are fictional, not affiliated brands.
export const offerings=[
 ['multi-services','Multi-Services Company','OnePoint Multi-Services','Multi-Services Company','Multi-Services Company'],
 ['services','Service company','Clearpath Business Services','Services','Administrative & document support'],
 ['building-store','Construction-Building Supply retailer','Cornerstone Building Supply','Construction & trades','Building supplies'],
 ['salon','Beauty salon','Belle Vie Hair Studio','Beauty & personal care','Hair salon'],
 ['transport','Transportation company','Blue Horizon Transport','Logistics & transportation','Transportation'],
 ['education','Education & training','Bright Path Learning','Education & training','Learning services'],
 ['construction','Independent construction worker','Cedar Craft Construction','Construction & trades','Independent construction worker'],
 ['lawn','Lawn care & grass cutting','Green Meadow Lawn Care','Agriculture & gardening','Lawn care & grass cutting'],
 ['electrician','Electrician','Bright Spark Electrical','Construction & trades','Electrician'],
 ['mechanic','Independent mechanic','Reliable Road Auto Care','Automotive','Independent mechanic'],
 ['tax','Tax preparation','Clear Ledger Tax Services','Tax preparation','Individual returns'],
 ['immigration','Immigration services','New Path Document Services','Immigration services','Immigration forms'],
 ['grocery','Grocery supermarket','Fresh Basket Market','Food & beverage','Packaged products']
].map(([id,label,company,industry,category])=>({id,label,company,industry,category}));
export const ownerOfferings=[{id:'church',label:'Nonprofit / church',company:'Hope Community Church',industry:'Churches & faith organizations',category:'Churches'}];
export function ownerAccess(account){return !!account?.user?.id&&!account.offline&&account.entitlement?.role==='owner'&&account.entitlement?.unlimited===true;}
export const availableOfferings=account=>ownerAccess(account)?[...offerings,...ownerOfferings]:offerings;
export const publicIndustries=()=>[...new Set(offerings.map(x=>x.industry))];
export const publicOfferingById=id=>offerings.find(x=>x.id===id);
export const publicCategories=industry=>offerings.filter(x=>x.industry===industry).map(x=>x.category);
export const offeringFor=(industry,category,account)=>availableOfferings(account).find(x=>x.industry===industry&&x.category===category);
