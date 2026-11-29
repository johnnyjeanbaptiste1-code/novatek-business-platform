# Launch readiness — September 25, 2026

## Completed in this revision
- Created and verified all eight v2 prices in NovaTek Business Solutions Inc sandbox only: Starter 39/390, Growth 79/790, Business 139/1390, Team 249/2490 USD monthly/annual.
- Sandbox portal plan-change catalog updated; existing subscriptions and legacy prices retained.
- App checkout uses v2 prices; legacy subscriptions still reconcile. Old-price unfinished checkouts are rejected until expiration. New sessions use fresh server-generated idempotency identities.
- Checkout requires verified identity, tester allowlist, sandbox key, signed webhooks and portal configuration. Owner remains exempt.
- Stripe accepted two unpaid test sessions, Starter monthly 3900 cents and Team annual 249000 cents. No card entered, payment made or subscription created. Sessions were not sent to customers and expire automatically.
- 113 automated tests passed. These include price/UI consistency, legacy recognition, auth/isolation, quotas, financial calculations and webhook rejection/deduplication.

## Remaining blockers — do not launch paid production yet
1. Hosted restricted test key and hosted webhook signing secret are absent. Local memory-only keys are not available in hosted runtime. Connector access does not grant credentials to the app.
2. Hosted webhook ingress must be reachable by Stripe while preserving invitation-only workspace access, then tested with signed events. Do not make the entire site public as a workaround.
3. Hosted transactional email/messaging and AI are not configured. Email authentication delivery is separate from application notifications and pricing replies.
4. Apple/Microsoft OAuth, secure document storage/retention and backup restore/operational alerting need completion and acceptance evidence.
5. Complete business-wide trial quotas and global cost limits before enabling paid provider calls; the demonstration is not full production enforcement.
6. Full paid lifecycle testing after secrets are connected: checkout to webhook to entitlement, failures, renewal, cancellation and notifications. Actual live payment activation requires owner review.

No production domain change, provider upgrade, purchase or real charge was performed. The separate Business Builder was preserved.
