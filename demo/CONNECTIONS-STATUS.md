# Trial and connections — 24 September 2026

Unpublished work. No production deployment, real payment or outbound message.

## Trial design

Seven consecutive days from verified enrollment. No card and no automatic conversion. One trial per business and verified identity; do not reset when members, devices, industries or plans change. Counters are lifetime allowances. Deletion, editing and failed provider operations must not replenish allowances automatically. Read-only navigation remains available; cap work creation, generation, delivery and file operations rather than accessibility/navigation clicks.

The policy in worker/trial-policy.js defines 10 contacts and catalog additions, 3 each of the main business transactions, 2 generations per report type, 2 requests per AI category, 3 extraction operations, 3 email deliveries, 2 simulations per SMS/WhatsApp channel and zero provider-paid SMS/WhatsApp deliveries. Two users total. Planned storage: 3 uploads, 2 MB each, 10 MB account maximum. Sample catalogs do not count as newly created records.

One dollar per trial is a conservative reservation ceiling for provider-variable costs, not a measured cost estimate or total hosting/support budget. Reserve a server-computed worst-case cost BEFORE contacting a provider; require bounded input/output, destination pricing, no unbounded tools or autonomous loops, and no automatic retries with new operation IDs. Block unknown costs. Successful duplicate reservations MUST return the stored result, never call a provider twice. The reservation ledger intentionally does not refund failures. Membership and feature keys must be resolved by trusted server handlers, never by client input.

Suggested initial enrollment: 25 manually approved businesses maximum and a $25 total variable-service budget. A platform-wide atomic budget, provider spending controls and kill switch must be implemented before this is promised as enforced. Use CAPTCHA and rate limits on signup, verification and reset delivery; exclude mass campaigns, purchased lead lists, arbitrary URL fetching, bulk imports and forwarding. Trial email goes only to the verified tester initially. Referral credit requires an actual qualifying paid subscription, never a trial signup. Do not collect government IDs merely to prevent trial abuse. Security/auth messages require separate per-address/IP/account throttles; preserve recovery/support routes at expiry.

## Implemented and tested

- Standalone server quota component: non-resettable start, expiry, separate feature counters, report-specific caps, reserved cost ceiling, optimistic concurrency and replay protection.
- Existing Stripe sandbox verified. All eight prices now exist; Team is $179/month or $1,790/year. Other products in the sandbox were not altered.
- Sandbox-only Checkout endpoint with a fixed price allowlist, verified identities, invited tester allowlist, owner exemption, request validation, idempotency and three-attempt test cap.
- SDK verification of signed sandbox webhook events and deduplicated receipt storage. Receipt storage does NOT grant paid access.
- Build bundles the Stripe SDK for the worker. No keys in client files.

## Not activated / required next

1. Trial enrollment endpoint, business-level membership/deduplication, all operation-handler hooks, storage limits and global budget. The demo UI is intentionally NOT represented as production enforcement. Current authenticated sync remains per-user and does not yet enforce this new policy.
2. Stripe sandbox restricted server key and webhook signing secret in runtime secrets, plus an invited non-owner test user. Runtime needs STRIPE_MODE=sandbox and BILLING_TEST_USER_IDS. The connector's access does not provision application credentials.
3. Public private-test HTTPS destination, webhook registration, full payment/subscription reconciliation, cancellation portal, plan entitlements, failed payments and end-to-end sandbox tests. No success-page entitlement grants. Refund/dispute policy and tax configuration remain launch checks.
4. Transactional email sender verification for a NovaTek domain. Connected Resend currently verifies only an unrelated insurance domain; no sender/domain changes performed. SPF/DKIM/DMARC and SMTP configuration for auth required before sending.
5. Messaging sender registrations/consent/suppression, priced prepaid credit enforcement, and delivery callbacks. Free-trial SMS/WhatsApp remain simulation-only.
6. AI provider key, bounded service adapters, token limits, quota reservations and approved non-PHI data handling. No live AI costs enabled.

For future usage-based charging evaluate Metronome with Stripe subscriptions, rather than adding uncapped postpaid usage. Provider credentials must be entered into secret storage, never into chat or source control.
