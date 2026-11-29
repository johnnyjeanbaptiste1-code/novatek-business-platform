// Sandbox-only adapter. Credentials and access tokens must remain server-side.
// This does not connect customer banks or post accounting entries.
export async function syncSandboxFeed(env,input,fetcher=fetch){
 if(env.BANK_FEED_MODE!=='sandbox'||!env.BANK_FEED_CLIENT_ID||!env.BANK_FEED_SECRET)throw Error('Bank feed sandbox is not configured.');
 if(!input.owner||!input.itemId||!input.accessToken||input.saved?.owner&&input.saved.owner!==input.owner||input.saved?.itemId&&input.saved.itemId!==input.itemId)throw Error('Bank feed ownership mismatch.');
 const previous=input.saved||{owner:input.owner,itemId:input.itemId,cursor:'',transactions:[]};
 let cursor=previous.cursor;const rows=new Map(previous.transactions.map(r=>[r.transaction_id,r]));
 for(let page=0;page<100;page++){
  const response=await fetcher('https://sandbox.plaid.com/transactions/sync',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({client_id:env.BANK_FEED_CLIENT_ID,secret:env.BANK_FEED_SECRET,access_token:input.accessToken,cursor,count:500}),signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('Bank feed update failed. Previous cursor and records retained.');
  const batch=await response.json();if(typeof batch.next_cursor!=='string'||typeof batch.has_more!=='boolean'||!['added','modified','removed'].every(k=>Array.isArray(batch[k])))throw Error('Invalid bank feed response.');
  for(const r of batch.removed)rows.delete(r.transaction_id);
  for(const r of [...batch.added,...batch.modified]){
   if(!r.transaction_id||!r.account_id||!Number.isFinite(r.amount))throw Error('Invalid bank transaction.');
   if(r.pending_transaction_id)rows.delete(r.pending_transaction_id);
   rows.set(r.transaction_id,{transaction_id:r.transaction_id,account_id:r.account_id,date:r.date,name:r.name,amountCents:-Math.round(r.amount*100),currency:r.iso_currency_code||null,pending:r.pending===true});
  }
  if(batch.has_more&&batch.next_cursor===cursor)throw Error('Bank feed cursor did not advance.');cursor=batch.next_cursor;
  if(!batch.has_more)return {...previous,cursor,transactions:[...rows.values()],checkedAt:new Date().toISOString(),mode:'sandbox',postedToBooks:false};
 }
 throw Error('Bank feed update exceeded page limit. Previous cursor and records retained.');
}
