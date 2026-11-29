# NovaTek acceptance test — September 24, 2026

Decision: NOT READY for a paid or real-customer launch. A restricted fictional-data demo requires the failures below to be resolved or explicitly excluded. No production deployment, paid upgrade, real charge, or new external message was performed during this acceptance pass.

## Evidence and limits

- Re-ran the full existing automated suite: 49 tests passed, 0 failed. Tests use isolated SQLite databases, mocked identity/payment/email responses, and JavaScript model fixtures. They are not evidence of live provider integration.
- Added and ran `acceptance-check.mjs`: 4 financial acceptance checks passed after correcting the three failures. It uses fictional records in memory and changes no saved business data.
- Used the existing fictional audit workspace on localhost:4175, separate from the review workspace on 4174. Saved one fictional expense named “Acceptance QA stationery” ($37.50) and a follow-up draft. No actual message sent.
- Browser observations and code inspection are identified separately below. Earlier tests are historical evidence, not re-runs this turn.

## Results by requested area

| Area | Result | Evidence / remaining work |
|---|---|---|
| 1. Account lifecycle | PARTIAL / USER-CONFIRMED EMAIL FLOW | Automated auth rejects missing configuration, unverified users, malformed profiles and authority claims. Historical Google and email login success exists. IONOS custom SMTP is saved. The owner confirmed password-reset email receipt, then signup verification, business setup and workspace entry for the approved test alias. These are user-confirmed results, not independently observed browser completion. Password-reset completion and logout still require verification. Apple/Microsoft remain unconfigured. |
| 2. Business isolation | PARTIAL / LAUNCH BLOCKER | Automated test proves separate mocked verified identities do not share profiles or contact snapshots. This is not a two-real-business, document-storage or team-role test. Server workspace key is user ID; Team & roles is explicitly demonstrative. Enforced shared-business membership/roles are not complete. |
| 3. Core workflows | PARTIAL / FAILED PREFILL | Nine routes loaded: Expenses, Payments, Quotes, Invoices, Reports, Team & roles, Billing, Integrations, Settings. Expense saved and opened matching $37.50 confirmation draft. Selecting Marie Laurent filled the recipient name but left email, phone and hidden contact ID empty; reproduced after reload. New deal also showed the chosen contact’s name with empty email/phone. Manual entry worked. Full contact-to-report chain, edits and conversion were not repeated in this pass. Prior audit covered fictional engagement/deal/project/payment/quote/invoice creation. |
| 4. Offline recovery | PARTIAL / LAUNCH BLOCKER | Automated stale-write rejection, nonoverlapping merge and conflict preservation pass. These are simulated two-client models, not two physical devices. Source inspection shows authenticated workspace startup requires an online user/profile check; catch screen says “Connect to continue.” Therefore authenticated offline restart is not established, even though preview offline caching exists. Real network loss, process restart and second-device recovery remain pending. |
| 5. Messaging | PARTIAL / BLOCKED | Expense draft independently switched EN → FR → HT → ES → EN with matching translated body and closing. Source record ID and amount remained unchanged. Draft saved. Full signature fields absent because this fictional business profile lacks them. “Send through NovaTek” showed no new visible feedback in the unauthenticated demo. Automated validation, signed webhooks and single-claim outbox tests pass with mocks. New isolated endpoint tests pass for scheduled queueing, cancellation ownership, canceled-message non-delivery, retry deduplication, content preservation, rejection/timeout handling and suppression. Actual opt-out collection and end-to-end app delivery remain unverified. Authentication SMTP does not configure the application message transport. Earlier Resend email and Twilio preset SMS delivery were provider-console/connector tests, not app tests. |
| 6. Billing and limits | PARTIAL / LAUNCH BLOCKER | Mock subscription reconciliation covers active, past-due, cancel-at-period-end and canceled states; owner exemption and concurrent quota tests pass. Trial API explicitly reports pending-operation-wiring. No actual sandbox checkout, renewal, failed card, portal cancellation, referral award/reversal or 10-seat enforcement was completed. Referral terms/UI do not establish a working credit ledger. No live charges permitted. |
| 7. Uploads and scanning | PARTIAL / HARDWARE BLOCKED | Parser tests pass for contact text (excluding identifiers) and catalog CSV quoting/barcodes. Earlier sample PDF/photo and keyboard-wedge simulations are recorded in WORKFLOW-AUDIT.md. Actual camera, physical USB/Bluetooth scanner, unknown code handling, broad OCR accuracy and authorized cross-business file access were not verified in this pass. Secure sensitive-document processing is not certified. |
| 8. Financial accuracy | PARTIAL / THREE ERRORS FIXED | Independent expected-value tests now pass for discounted revenue, excluding void invoices, and excluding deleted inventory. Accounting inventory totals use the same active-product filter. Existing statement-equality tests pass but do not validate accounting correctness. AR aging uses fixed September 23 dates and full invoice totals; AP aging places everything in Current. Illustrative balances remain in reports. Do not use as real accounting statements. |
| 9. Languages and devices | PARTIAL / FAILED LEGAL FLOW | Dictionary completeness and reverse switching tests pass. Receipt-request templates switched through all four languages in-browser. Earlier landing notice/link-label translations were verified. Legal page body has no translation script or selector and remains English. Mobile width check at 390×844 showed no horizontal page overflow on Integrations and the invoice dialog; this is not comprehensive iOS/Android/accessibility certification. Viewport override restored. |
| 10. Operations | BLOCKED / NOT CERTIFIED | No production backup restoration, alert delivery, scheduler recovery, public deployment rollback or full secret-exposure audit completed. Local review/audit servers inject an owner header and are demo infrastructure, not public authentication gates. Do not expose these servers as an invitation-only production system. SMTP transport still requires implementation for app notifications; current sender code uses Resend. |

## Independent financial checks

| Test | Expected | Actual | Result |
|---|---:|---:|---|
| 2 × $125, minus $25 discount, plus 10% tax | $247.50 | $247.50 | PASS |
| Revenue increase for that invoice, excluding tax | $225.00 | $225.00 | PASS |
| Revenue increase after invoice is voided | $0.00 | $0.00 | PASS |
| Active inventory: 2 × $10; deleted inventory: 2 × $30 excluded | $20.00 | $20.00 | PASS |

## Required order before acceptance

1. Business email: use existing IONOS Mail Basic sender, enter credentials through a secure setup screen, configure Supabase SMTP, implement app SMTP transport, then test verification/reset/delivery/failure. Supabase is shared with Business Builder: confirm sender/template impact and preserve existing redirects.
2. Cloud data: implement shared-business membership and server-enforced roles, secure file storage, authenticated offline reopening, then test two real isolated businesses and conflicting devices.
3. Fix recipient prefill and financial failures; repeat the entire contact → invoice → partial payment → reports chain against fixed expected figures.
4. Stripe sandbox: connect server credentials/webhook destination, run actual test checkout and lifecycle cases; finish quotas and referral ledger. Keep payment activation test-only.
5. AI: connect bounded document/text processing only after storage rules and budgets are enforced. Keep simulated features labeled.
6. Remaining OAuth/messaging: configure Apple/Microsoft if offered. Twilio free trial supports preset testing, not custom NovaTek customer messages; no upgrade authorized.
7. Translate legal-page bodies and remaining dynamic/error text; run mobile and real hardware tests with the owner.
8. Prove restore, monitoring, retry safety and rollback. Deploy an authenticated invitation-only staging environment only after review and publishing approval.

## Owner input needed

- Supabase authentication SMTP is configured. Application notification SMTP still needs implementation and a separate secure runtime credential setup; do not send passwords in chat.
- Availability of a second device and barcode scanner/phone camera.
- Separate non-owner test identities and approved sandbox credentials when their stages are reached.

This report is a current acceptance assessment, not a claim that every requested live test ran. Blocked cases remain pending until their prerequisites exist. Production and the separate Business Builder were not changed.

## Latest test boundary

The latest pass changed only local financial report calculations and added isolated message acceptance tests. No external client message, paid upgrade or deployment was performed. Full accounting certification, real two-business role enforcement, live Stripe lifecycle, real-device offline recovery, legal-body translation, camera/scanner tests and operational restore remain pending.

## Live IONOS application email test — September 24, 2026

The local SMTP setup verified the existing mailbox credentials over required TLS. The application outbox sent one labeled connection-test email from info@novatekbusinesssolutions.com to the approved johnnyjeanbaptiste1@gmail.com inbox. The setup page showed IONOS acceptance and the owner explicitly confirmed receipt. Result: live application outbox-to-inbox delivery PASSED for this test. No password was written to disk. The connection lasts only for the current local server process; sending is restricted to that test inbox and the 20-message daily budget. This does not establish delivery of scheduled customer messages, production uptime, bounce processing, or SMS/WhatsApp. The automated suite now has 53 passing tests, including SMTP configuration and local setup protections. Earlier statements that SMTP transport still requires implementation are superseded for this local runtime only.

## Google OAuth and logout — live browser test

September 24, 2026: Started Continue with Google from localhost:4173/auth.html, selected the approved owner Google account, and observed return to localhost:4173 with the NovaTek Business Management workspace and saved business profile. No Business Builder navigation occurred and no provider settings were changed. Confirmed logout returned to auth.html. Direct navigation to the workspace afterward redirected to auth.html. Result: Google return, logout, and signed-out workspace routing PASSED in this browser. Apple/Microsoft remain untested and disabled. The logout confirmation heading was still English in the Creole UI; translation follow-up remains necessary.


## Local corrections after Google test

Added French, Creole and Spanish logout/leave-demo headings and missing-due-date labels. Verified the Creole logout dialog visibly says Dekonekte? in the signed-in browser. Replaced the stale sender-not-configured notice with an approved-test-account notice. Receivables now subtract valid recorded partial payments and exclude draft/void/deleted invoices; aging uses the report date and separately reports missing due dates. AP aging excludes deleted expenses and uses actual due dates. Empty pipelines show zero average deal value. Guardian excludes deleted/voided invoices and deleted payments. All 53 automated tests and 12 independent financial checks pass. Local build completed and offline cache advanced to v31; running SMTP session was not restarted. Legal-body translation, production financial ledger, team-role enforcement, real offline-device recovery, provider activation and operational readiness remain outstanding; these corrections are not launch certification.


## WhatsApp provider-console test — September 24, 2026

Selected approved recipient +19546098414 after user completed sandbox enrollment. Sent exactly one Twilio preset Appointment Reminders test message from +17372324091. Refreshed Logs: outbound at 1:27:04 PM EDT shows Delivered. The preset describes a fictional appointment and explicitly identifies itself as a Twilio test. Trial counter decreased from 92 to 91. No upgrade or NovaTek application integration was performed. Result: provider-console outbound WhatsApp delivery PASSED; NovaTek automated WhatsApp delivery remains unconnected.


## Messaging integration prepared — September 24, 2026

Added queued-email cancellation controls and error display. Added owner-only fixed WhatsApp trial-template sending from NovaTek, server-owned recipient/sender/template, five-test daily cap, duplicate prevention, uncertain timeout handling and provider status lookup. Auth Token remains server-memory-only via loopback setup with random token and same-origin checks; account verification refuses non-Trial accounts. All 57 automated tests passed before the final translation-only build, which compiled 861 entries. Live application WhatsApp test is waiting on secure token entry. Restart loaded the backend changes and cleared the earlier in-memory IONOS connection; the email reconnection page is open. Full custom SMS/WhatsApp, scheduling, opt-out ingestion, Stripe, roles, offline reopening, legal body translation and operations remain outstanding. No production publication or upgrade.



## Application WhatsApp live test — September 24, 2026
Owner signed into NovaTek with Google. One fixed WhatsApp test was sent from NovaTek to the approved recipient ending 8414. Twilio logs confirm Delivered at 1:41:51 PM EDT. This is an actual application-to-provider test, distinct from the earlier console test. No paid account upgrade. Fixed trial template only; custom campaigns, translated WhatsApp messages and scheduled WhatsApp remain unavailable. Fixed a UI issue where refresh only showed a transient toast while the original queued status remained in the dialog.


## Stripe sandbox preparation
Verified Stripe account acct_1UEqbHPIBcPV4qmt in sandbox mode via connected Stripe API. All eight NovaTek prices match the app catalog: 29/290, 59/590, 99/990, 179/1790 USD monthly/annual. Existing unrelated products were not modified. Added loopback-only, origin-checked, private-token-protected key entry. Key stays in memory and is checked against the exact sandbox account and every approved price. No checkout or charge created. Five new automated tests cover live-key rejection, wrong-account rejection, changed prices, origin protection, fixed server-side checkout parameters, signed webhook tampering and event deduplication. Actual application checkout, event forwarding, renewals and cancellation remain blocked until key entry and local webhook connection. Preview restart cleared temporary email and mobile credentials; Supabase SMTP remains independently configured.

Stripe event listener preparation: installed official @stripe/cli 1.51.1 locally. Added sandbox-only listener for this account's subscription, invoice and checkout events, forwarding solely to 127.0.0.1:4173/api/stripe/webhook. Signing secret stays in server memory. Listener exit clears readiness; startup timeout and permission failures keep checkout disabled. Three listener tests pass, including split output handling, no keys in command arguments, and failure cleanup. Live Stripe forwarding is pending user credential re-entry after restart; do not report event delivery or checkout as passed yet.

### Stripe sandbox checkout acceptance — verified 2026-09-24
- Approved test account johnnyjeanbaptiste1+novatek-test@gmail.com (verified auth ID b34bfcad-f3c6-4856-be2b-4e23593b6ff2) added to local billing invitation list.
- CLI authorization restricted to NovaTek sandbox acct_1UEqbHPIBcPV4qmt, test mode. Listener uses separately approved CLI authorization; checkout uses restricted test key in server memory.
- Fixed sandbox checkout incompatibility with account-default Managed Payments by explicitly disabling Managed Payments for this sandbox checkout request only; account-wide settings unchanged.
- User completed hosted Starter monthly checkout. Stripe invoice in_1UJIBjPIBcPV4qmtO0vj8Uui independently retrieved: livemode=false, status=paid, amount_paid=2900 USD cents, amount_remaining=0.
- Local verified webhook event store contains checkout.session.completed (evt_1UJIBoPIBcPV4qmtY8dEMIHN) and invoice.paid (evt_1UJIBnPIBcPV4qmt1Z65kORK).
- Subscription sub_1UJIBmPIBcPV4qmt4XJNkQiO persisted as starter/active; browser shows active through 2026-10-24. Return URL alone is not used to activate access.
- Remaining: dedicated customer portal configuration, cancellation/renewal/failure scenarios, annual and 10-seat hosted-checkout checks, production tax setup and approval. No live payment or deployment occurred.

### Sandbox portal and cancellation — verified 2026-09-24
- Created portal configuration bpc_1UJIKHPIBcPV4qmtIJtHGrYY, livemode=false, dedicated to NovaTek Business Management. Invoice history and payment-method controls enabled; plan changes not yet enabled. Stripe reports this configuration as the sandbox default (first configuration).
- Manage subscription opened authenticated Stripe portal and displayed paid $29 invoice and test Visa 4242.
- Tested cancellation at period end and reversal through the portal. Found Stripe sets cancel_at with cancel_at_period_end=false; corrected subscriptionSnapshot to recognize explicit scheduled cancellation dates. Regression test added; seven focused tests passed.
- Repeated cancellation after fix; signed customer.subscription.updated event persisted cancel_at_end=1. Browser independently displays starter / active / 10-24-2026 / Cancellation scheduled.
- Final test subscription remains active until October 24, 2026, with cancellation scheduled. No real money moved.
- Actual renewal collection, failed payments, annual/10-seat checkout, plan changes, referral credits remain unverified. Portal payment-method controls were observed but not modified.

### Isolated sandbox renewal, failure recovery and plan change — verified 2026-09-24
- Enabled portal price changes for the eight approved NovaTek prices only. Quantity editing remains disabled. Changes invoice prorations immediately.
- Created fictional customer cus_VJwM8WzqdNinK5, subscription sub_1UJITNPIBcPV4qmtXxC7Zy7b and test clock clock_1UJITKPIBcPV4qmtcYwl9SVG. Local synthetic QA mapping is novatek-qa-20260924; no real customer identity or email was used.
- Advanced one monthly cycle: renewal invoice in_1UJITjPIBcPV4qmtRvIw5EuV paid 2900 USD cents.
- Assigned Stripe's attachable failure test payment method and advanced another cycle: invoice in_1UJIXoPIBcPV4qmtloWWDtTC remained open/unpaid. Signed webhook reconciliation set local subscription to past_due and subscriptionStatus returned active=false.
- Replaced the failing test method and paid that invoice: paid 2900 USD cents. Signed webhook reconciliation restored local status=active and active=true.
- API plan change to Team annual price_1UJBjBPIBcPV4qmtk32S16P7 succeeded. Prorated invoice in_1UJIZWPIBcPV4qmt5w6tEC2q paid 146152 USD cents; this is a simulated mid-cycle change, not the standard full-year price. Local signed-event reconciliation reports team/year, active=true, seats=10.
- Four focused test files passed all 14 checks, covering cancellation dates, listener lifecycle, setup limits, price restrictions and webhook signatures/deduplication.
- Evidence: sandbox-billing-qa.json and explicit opt-in tests/sandbox-billing-runner.mjs. The signed-in invited customer's previously scheduled cancellation was not changed by these isolated tests.
- Scope: real sandbox API operations and signed local webhook reconciliation passed. Annual/Team hosted Checkout browser acceptance, portal plan-change UI acceptance, actual enforcement of ten team memberships, referral credits and production tax handling remain unverified. No live payment, production deployment, or provider upgrade occurred.

### Billing browser review and implementation gaps — follow-up
- Found existing subscribers were offered a new checkout even though the server correctly blocks duplicate subscriptions. Updated plan review to read current server status and route existing subscribers to Manage subscription. Status lookup failure stops the action; server protections remain authoritative.
- Browser verified Team annual review at $1,790 with ten users, explanatory plan-management text and successful navigation into the sandbox portal.
- Portal displays all four monthly and annual prices. Selected Team annual and reached the confirmation screen showing $1,790 yearly and $1,760.92 due today after proration. Did not confirm on the invited user's subscription: its October 24 cancellation remains preserved. This verifies the plan-change review UI, not a new annual hosted Checkout purchase.
- Code inspection confirms team entries remain demonstration records in the synced workspace, not authenticated business memberships. Ten-seat allowance reporting is not ten-seat enforcement. Referral credits remain explicitly inactive, with no qualifying-payment credit ledger. Both require backend business membership/identity implementation before paid activation.
- Rebuilt local assets and compiled 866 translation entries. No production deployment.

### Team-seat reservation backend — implementation and automated verification
- Added /api/team/seats in source, authenticated through the existing verified-user check. Each owner manages only their own reservations. Capacity comes from current server subscription state; client owner IDs and limits are ignored. Free/inactive accounts have one owner seat; verified platform owner remains exempt.
- Atomic conditional SQL limits pending reservations plus owner to the plan capacity. Reservations expire after seven days and can be revoked by their owner. Downgrades do not delete reservations but block additional reservations while over capacity.
- Four new tests cover twenty simultaneous requests against ten seats, duplicate reservations, unrelated-owner isolation, expiry, revocation, downgrades, failed subscriptions, client authority spoofing, foreign origins and unauthenticated access.
- Full automated suite passed: 75 tests, zero failures. Build succeeded with 866 translation entries.
- This is a seat-reservation backend, not completed team access. No invitation messages, membership acceptance, or shared-workspace access were enabled. Existing demo team records are not real memberships. UI integration, authenticated shared-business permissions and referral credit processing remain unfinished.
- Running preview server was not restarted, preserving its in-memory billing connection. New endpoint is built but not loaded into that running process. No cloud schema changes, real reservations, production deployment or charges.

### Seat reservation interface — isolated browser acceptance
- Added Team & roles panel with email input, usage count, reserve, revoke, refresh and plan-review controls. Full capacity disables reservation submission; server still independently enforces the limit. Contact data is rendered with textContent. Pending reservations are explicitly not invitations or access grants.
- Tested on loopback port 4175 with an in-memory fictional database, not the owner's business: 9/10 → reserve last-seat@example.test → 10/10 with disabled submission → revoke → 9/10 with enabled submission.
- Added French, Haitian Creole and Spanish interface entries. Build compiled 879 entries. Initial localization test ran before compilation and failed on missing generated entries; rerun after build passed.
- Service-worker shell and readiness check advanced together to v33 and include the new script.
- Port 4173 retains its billing session and has not loaded the new backend. Its panel reports that server activation is pending. Shared membership, actual invitations and referral processing remain unfinished; no real invitations or payments were sent.

### Main local preview activation — verified
- Restarted only the confirmed NovaTek dev-server process on port 4173. Reconnected the existing restricted sandbox key through the local setup screen without printing or saving the key. Setup confirms sandbox key and payment-event listener connected.
- Main signed-in preview now loads /api/team/seats. Starter account shows Seats used: 1 / 1, no reservations, and disabled Reserve a seat. Review plans navigates back to Billing successfully.
- Corrected duplicate required-field marker and obsolete team notice claiming there is no sign-in. Demo roles still do not grant access; shared-workspace invitations and role permissions remain inactive.
- Built 880 translated entries; seven focused seat/localization tests passed. Team & roles left open for review. No subscription changed, message sent, real reservation made, or production site published.

### Read-only invitations and shared summaries — implemented locally
- Owners can generate a Viewer invitation for an unexpired seat reservation. Only a hash of the random 256-bit invitation token is stored; regenerating an unaccepted link invalidates the previous link. Links are shown for manual sharing; no email is sent automatically.
- Acceptance checks authenticated verified email against the reserved address, expiration, revocation and current subscription capacity. Accepted seats continue to count after the reservation's original expiration. Acceptance retries by the same identity are idempotent; another identity cannot use the invitation.
- Added a separate read-only shared page and GET-only data endpoint. Membership and current seat capacity are checked on every read. Revocation or insufficient capacity blocks further reads. Existing own-business synchronization and billing identities remain unchanged.
- Field allowlist exposes only structured contact, catalog, deal, quote, invoice and project summaries. Messages, attachments, tax identifiers, role/settings records and private notes are excluded. Shared records are not persisted in local browser storage. Offline/failure clears the reader; open pages recheck every 30 seconds and on focus. Previously viewed information cannot be recalled from a recipient.
- Four additional automated tests cover identity matching, token reuse/rotation, concurrent acceptance, expiration, revocation, paid-capacity loss, field exclusions, foreign origins and rejected write methods. Final complete suite: 79 passed, zero failures. Build contains 907 translation entries.
- Fictional loopback browser fixture exercised acceptance and displayed only the allowed records. French heading, navigation, search and column labels verified. Fixed a duplicated language picker encountered in that test.
- Main port 4173 server restarted and invitation endpoints loaded. Existing restricted sandbox credential restored via UI; setup confirms payment listener connected. Main Starter account remains 1/1 seats used. Local server now reloads compiled worker builds without dropping its in-memory provider configuration.
- Limits: no invitation was sent to a real person and two real authenticated accounts have not completed the acceptance flow together. Links currently point to localhost and are not externally shareable. Editing/Admin/Sales/Accountant roles, automated invitation emails, richer shared workflows and referral credits remain unfinished. No production deployment or live charge.

## Real-account Viewer acceptance completed
- Yahoo teammate accepted the invitation to BEST INCOME TAX SOLUTIONS SERVICES INC. The actual shared workspace displayed permitted fictional contacts and invoices, and the owner panel showed Viewer access active with 2 / 3 seats used.
- Browser contact filtering passed. Language switching exposed a section/filter reset; fixed by retaining both in memory across renders. Standard status labels now use the translation dictionary, and the access banner updates on language changes.
- Eight targeted team-seat/access tests passed, including email binding, unauthorized reads/writes, revocation, expired/rotated invitations, concurrency and capacity checks. These automated checks do not substitute for a live two-device revocation test.
- Editing roles remain unavailable. Invitation links are local-preview links; no external invitation email or production publication was performed.

## Offline recovery and isolation follow-up
- Rechecked authenticated business isolation and stale-write rejection with fictional identities and an isolated database; passed.
- Found and fixed a conflict-resolution data-loss risk: edits made while a conflict was pending could be overwritten when applying the chosen resolution. Resolution now merges subsequent local changes and requests another review when the same field has changed again.
- Added executable tests for offline persisted records surviving a simulated application restart, reconnect saving exactly once without duplicate records, preservation of unrelated later edits, and repeat review for same-field later edits.
- All 82 automated tests passed. Build succeeded; offline shell advanced to v34 so the corrected sync code is prepared in the new cache.
- These are isolated runtime/storage tests, not a physical two-device network-disconnection acceptance test. No real account records, memberships, provider settings, or production deployment were changed.

## Laptop acceptance and offline reload
- User reported Solutions Realty laptop offline creation/edit test passed after reconnect: synchronized, updated phone retained, no duplicate. This is user-reported physical-device acceptance with the tab kept open.
- Added offline reload continuity for an existing tab session verified online within 24 hours. Cached profile/identity is session-scoped and never authorizes API access. Sync re-verifies the same identity online; mismatched identity fails closed. Logout clears continuity. No access/refresh tokens moved to persistent local storage.
- Two new tests cover missing/mismatched/expired sessions, logout clearing, actual offline bootstrap without network, and online identity verification before synchronization. All 84 tests pass.
- Closing the tab/browser and starting a fresh session offline remains unsupported. Physical offline reload acceptance remains pending. Private Sites access-gate behavior must also be checked on the laptop.

## Trusted-device browser reopening
- Added explicit opt-in local access for a private browser profile. The user enables it only after core offline readiness and a fresh online account/profile verification. It is available for seven days since verified sign-in, renews for the same signed-in account, and clears on explicit sign-out or account switch.
- A new browser session can load cached workspace code and the correct account-scoped records without an access/refresh token. The persisted continuity record includes only minimal profile fields and identity, not credentials, tax identifiers, or addresses. This is local-device convenience, not an encrypted vault or server authorization mechanism; the UI explains that anyone using that browser profile can access the saved work.
- Reconnecting with no session or a different identity does not sync. A sign-in notice links to the login page; local changes remain account-scoped. Normal server verification remains authoritative. Shared Viewer pages do not use this local continuity path.
- Added tests for cold-session startup, expiration, mismatched identity, clearing, no persisted credentials, and a Wi-Fi-connected but unreachable-network startup. All 89 automated tests passed; built 923 translated entries and offline shell v38.
- Browser UI confirmed Core workspace Ready offline and the opt-in control. No real account was automatically opted in. Physical full-browser restart on the user's laptop and private hosting gate behavior remain pending user acceptance.
