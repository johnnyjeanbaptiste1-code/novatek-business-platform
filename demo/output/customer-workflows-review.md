# NovaTek customer workflows — local review

Prepared September 25, 2026. These changes are local and have not been published.

## Added under More

- Automations: opt-in rules for overdue invoices, customer quote acceptance, and signed onboarding packages. Each event creates a review action with a source link. Owners can complete actions and stop rules. Completed actions are not repeated; stopping a rule cancels its pending actions.
- Customer portal: explicitly select one customer's quotes, invoices and prepared signing requests. Create an expiring, revocable link restricted to that customer's verified account. Internal notes and other customers' records are excluded.
- Customer journey: review quote lines and prices, accept the current quote version, review/sign the exact prepared package, see recorded invoice balances, and open existing eligible Stripe payment links. Quote acceptance does not sign an agreement or collect payment.
- Four-language customer interface and mobile layout. Customer-provided document content is preserved rather than silently translated.

## Example

1. Save and synchronize a client and a quote.
2. In More → Customer portal, select that client and exactly which records to share. Review before creating the link.
3. Use Compose invitation to prepare a message. Creating a link does not send a message.
4. Enable Customer accepts a quote under More → Automations.
5. The customer signs in with the selected recipient email, reviews the current quote, confirms and accepts.
6. The owner receives a Prepare onboarding review action in the automation inbox. The action links back to its source. Prepare and share the actual onboarding agreement separately.
7. A successful package signature creates a start-work review action when that rule is enabled. Invoice payments and completed work remain explicit operations.

## Validation

- Entire automated suite: 186 passing, zero failing.
- Tests cover verified-recipient access, unrelated business isolation, explicit record selection, private-field exclusion, expiry/revocation, changed email, stale quote acceptance, duplicate events, stale rule changes, disabling rules, immediate signing event routing, financial rounding and excluded pending/failed/refunded/future payments.
- Browser checks: More navigation, owner sign-in gating, fictional portal, English/French/Haitian Creole/Spanish switching, and 390-pixel mobile layout.
- No real customer records shared; no messages sent; no payments created.

## Deployment and operational limits

- Publishing remains blocked by the deployment approval service's authentication failure. No hosted changes were made.
- Scheduled evaluation has a worker entry point but requires an actual hosting schedule and WORKFLOW_SCHEDULE_ENABLED=true after deployment. A configuration flag alone does not create a scheduler. Until activated, successful workspace synchronization, quote acceptance, signing and manual evaluation trigger checks.
- Rules create internal review actions, not automatic external delivery. They do not independently create invoices, collect payments, or start paid services.
- Portal operations require internet and verified sign-in. Private portal responses are no-store and are not added to the offline shell cache.
- Portal revocation does not revoke a separate signing request already shared. Revoke the unsigned package separately if needed.
- Completed and cancelled instances of the same event are retained rather than recreated. An already-paid invoice becoming unpaid again with the same due date needs manual review in this first release.
- Management currently belongs to the business owner's workspace. Delegated team management is not added by these endpoints.
- The scheduled sweep evaluates up to 100 businesses per invocation, ordered by last check. Accepted quote and signed package evaluation each considers the latest 1,000 entries per business; expansion requires paging and load tests.
- A hosted end-to-end test with an owner and invited customer is still required after deployment. Existing Stripe links and signing services must be configured; this change does not activate providers.

## Local preview

Customer example: http://127.0.0.1:4174/customer-portal.html?demo=1

Management: http://127.0.0.1:4174/?view=More

The fictional portal disables acceptance, signatures and payments. Owner management requires real verified authentication when deployed; the local demo shows its sign-in requirement.
