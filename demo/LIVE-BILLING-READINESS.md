# Live billing preparation — 28 September 2026

Stripe live account: acct_1UEqbAAqiQW0Wv7z (NovaTek Business Solutions Inc).
Verified charges_enabled and payouts_enabled; no currently due or past-due account requirements.

Created a separate Business Management catalog: Starter $39/month or $390/year; Growth $79/$790; Business $139/$1,390; Team $249/$2,490. Eight USD prices, exclusive of applicable tax. No automatic tax was enabled. Dedicated portal: bpc_1UKiwnAqiQW0Wv7zYAfgxmeg. Existing NovaTek applications and their webhooks were not changed.

Application changes:

- Explicit sandbox/live catalog selection; restricted key/account checks; current provider price validation before checkout.
- Seven separate production tables via migration 0002. Existing sandbox subscriptions cannot grant live access.
- Signed event verification, replay deduplication and metadata ownership checks. The current subscription is re-read under a lock before changing access.
- Pausing new checkout preserves event processing and existing customer portal access.
- Three new checkout attempts per UTC day in live mode; existing sessions resume without consuming another attempt.
- Checkout language distinguishes real recurring payments from sandbox tests; new critical notices translated into French, Haitian Creole and Spanish.

Validation: 411 automated tests pass, including seven new production-billing tests. These are simulated provider-event and database tests, not a real-money checkout.

## Required before enabling live subscriptions

1. Create a dedicated restricted rk_live_ runtime key: Accounts/Prices/Subscriptions read; Customers/Checkout Sessions/Customer Portal write. No transfers, payouts, CLI or broad core permission. Enter and submit the new key through a secure handoff, never chat.
2. Create a dedicated live webhook for /api/stripe/webhook and securely store its signing secret. Verify delivery with the exact published runtime and account. Do not reuse another application's endpoint or secret.
3. Set STRIPE_MODE=live, STRIPE_ACCOUNT_ID as above, runtime restricted key, matching webhook secret, dedicated portal ID. Keep LIVE_BILLING_ENABLED=false until operational checks complete. Apply environment values through a deployment.
4. Validate hosted live account/price reads and portal configuration. Real payment testing requires an explicit customer-authorized transaction; no charges were made in this preparation.
5. Finish subscriber email activation and independent recovery evidence before advertising complete service availability.

## Known operational limits

Hosted email remains test-recipient restricted. Subscription purchase does not automatically enable SMS, WhatsApp, AI, calendar or other unavailable integrations. Billing email delivery remains sandbox-only. Independent restore of database plus private files, encryption key, auth/provider setup, deployment and DNS is not yet demonstrated.

Grocery stock/branch sales currently accept whole units. Weighted products and scale integration are not implemented. A physical barcode scanner, receipt printer and the customer's complete checkout workflow still need acceptance testing. Do not represent this as a fully validated grocery POS.

No customer subscriptions, payments, transfers, purchases or payouts were created.
