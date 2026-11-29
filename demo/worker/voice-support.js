import {authenticatedUser, authenticationAssurance, accountEntitlement} from './auth.js';
import {environmentSubscription} from './subscriptions.js';
import {createVoiceSupportEndpoint} from './voice-service.mjs';
export const voiceSupportEndpoint=createVoiceSupportEndpoint({authenticatedUser,authenticationAssurance,accountEntitlement,environmentSubscription});
