export const signupMessage='You need to sign up to have full access to this feature. Paid services also require service activation. Tester accounts cannot use paid production services.';
// No client-side plan, trial, sandbox subscription or tester allowlist authorizes spending.
// Only an explicit server-side operator switch permits the verified NovaTek owner to test.
export function meteredAllowed(env,userId){return env.METERED_OWNER_TEST_ENABLED==='true'&&!!env.NOVATEK_OWNER_USER_ID&&userId===env.NOVATEK_OWNER_USER_ID}
export function meteredDenied(){return new Response(JSON.stringify({error:signupMessage,code:'service_activation_required',signupUrl:'/auth.html?mode=signup',productionEnabled:false}),{status:403,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}})}
export function integrationAccess(){return {mode:'preview',productionEnabled:false,signupUrl:'/auth.html?mode=signup',message:signupMessage}}
