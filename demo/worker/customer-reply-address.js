// Resolve only the authenticated business's saved profile, never a send-request override.
export function validReplyAddress(value){
 return typeof value==='string'&&value.length<=254&&!/[\x00-\x20\x7f,;<>"\\]/.test(value)&&/^[^@]+@[^@.]+(?:\.[^@.]+)+$/.test(value);
}
export const replyAddressError='Add a valid company email address in Business settings and wait for synchronization before sending. Customer replies will go to that address.';
export async function customerReplyAddress(db,owner){
 if(!db||!owner)return '';
 const workspaceTable=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='novatek_workspace'").first();
 if(workspaceTable){
  const row=await db.prepare('SELECT data FROM novatek_workspace WHERE id=?').bind('user:'+owner).first();
  const profile=JSON.parse(row?.data||'{}').businessProfile;
  // A deliberately cleared or invalid current email must not fall back to stale signup data.
  if(profile&&Object.hasOwn(profile,'email'))return validReplyAddress(profile.email)?profile.email:'';
 }
 const signupTable=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='novatek_profiles'").first();
 if(!signupTable)return '';
 const row=await db.prepare('SELECT data FROM novatek_profiles WHERE user_id=?').bind(owner).first();
 const email=JSON.parse(row?.data||'{}').email;
 return validReplyAddress(email)?email:'';
}
