# NovaTek POS: restaurant and reader setup

Restaurant operations are available under NovaTek POS → Tables and Kitchen. Owners/managers create branch tables; staff select dine-in or takeaway, add items/instructions, and send the order. Kitchen stages are New → Preparing → Ready → Served. The kitchen board refreshes while visible. A table becomes available after its order is both paid and served. Orders use existing catalog items and inventory; ingredient recipes, split checks and tips are not included.

Sent orders reserve stock and lock their item quantities/instructions. Ordinary held retail carts do not reserve stock. Pending reader payments also reserve stock. An unprepared kitchen order may be cancelled; prepared orders require completing or resolving the order rather than silently restoring consumed stock. Customer returns retain the existing externally completed refund workflow; this release does not issue Stripe refunds.

## Reader integration — configuration required before activation

No hardware, paid service, subscription or live payment was purchased or created for this release. Local tests use an isolated database and a mocked Stripe provider. Actual Stripe sandbox and physical-reader acceptance remain required.

The integration uses Stripe's server-driven smart-reader APIs and direct charges on each subscriber's connected merchant account. It initially supports US accounts and USD; it rejects other legal entities until their merchant mapping is implemented. A barcode scanner is not a payment reader. Supported hardware must be registered in the connected Stripe account with a location. Owner setup lists existing readers only; it does not order or register hardware.

Production owner steps:

1. In an isolated Stripe sandbox, configure a dedicated restricted `STRIPE_TERMINAL_KEY` (test key) with the connected-account permissions required to read account readiness, read readers, process/cancel reader actions, and create/read/cancel PaymentIntents. Do not reuse the broad OAuth secret. Use Stripe's documentation to confirm current permission labels.
2. Configure the signed connected-account event destination `/api/pos-terminal/webhook` and its secret `STRIPE_TERMINAL_WEBHOOK_SECRET`. Subscribe to payment_intent.succeeded, payment_intent.payment_failed, payment_intent.canceled, terminal.reader.action_succeeded and terminal.reader.action_failed.
3. Use `STRIPE_MODE=sandbox` on that isolated environment and `POS_TERMINAL_ENABLED=true` only after the key and event destination are verified. Do not change the production Stripe mode to test readers.
4. Register a free simulated reader through Stripe's sandbox, assign it under POS → Card payments → Reader setup, and exercise success, decline, retry, cancellation, signed event delivery and refresh after lost connections. The UI's simulation buttons are restricted to sandbox owners.
5. After a compatible physical reader and live credentials/webhook are verified, configure production independently. Perform a separately customer-authorized payment and reconcile its receipt, stock and ledger before calling live reader acceptance complete.

The server computes totals and scopes calls to the saved connected merchant. A persisted payment attempt and provider idempotency keys protect retries. A browser timeout is never treated as payment success. Webhooks and Check status retrieve the authoritative intent and verify account, mode, metadata, amount and capture result. A confirmed payment that cannot post its stock/ledger remains marked “Payment received — review needed”; never charge it again. An ambiguous creation attempt older than 20 hours is blocked for manual Stripe review before reuse.

Recovery hosts must retain payment-disable settings. No production Terminal environment entries existed during this implementation, and none were added. The reader controls therefore remain gated until setup is completed.

Primary references: https://docs.stripe.com/terminal/payments/setup-integration?terminal-sdk-platform=server-driven ; https://docs.stripe.com/terminal/features/connect ; https://docs.stripe.com/terminal/references/testing
