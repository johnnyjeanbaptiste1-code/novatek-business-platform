import {environmentSubscription} from './subscriptions.js';

// An operator must explicitly admit each subscriber during the initial rollout.
// Browser profile fields, sandbox plans and a paid-looking client label do not authorize sending.
export async function subscriberEmailEnabled(env,userId){
 if(env.SUBSCRIBER_EMAIL_ENABLED!=='true'||env.STRIPE_MODE!=='live'||!env.DB||
    !String(env.SUBSCRIBER_EMAIL_USER_IDS||'').split(',').map(x=>x.trim()).includes(userId))return false;
 try{const s=await environmentSubscription(env,userId);return s.active===true&&s.seats>0;}catch{return false}
}
