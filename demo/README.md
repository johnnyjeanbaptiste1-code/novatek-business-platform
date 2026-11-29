# NovaTek private business preview

Industry-specific menus and automatically populated, editable catalogs cover retail, services, IT, hospitality, wholesale, immigration, tax preparation, insurance and business startup services. Catalog forms are a curated directory, not a complete or automatically updated government forms database. Prices start unset; users define service fees separately from filing fees. CSV/TXT and local image/PDF reading support reviewed catalog imports. Barcode scanners enter codes for catalog lookup; image barcode detection depends on browser support.

Customer document capture uses locally bundled OCR/PDF libraries. Original documents are not uploaded or persisted. Extracted contact fields require review and profile save. Reader assets must be prepared online once for offline extraction. English, French and Spanish OCR models are included. User interface translations cover navigation and selected labels, not every record.

Service worker caches the workspace. Local changes synchronize with the private owner workspace using a Worker and D1 binding DB. Revision checks prevent stale writes; three-way merges preserve independent changes, and conflicts require review. Only this preview owner is authorized by the platform identity header. This is not a production multi-tenant or team authorization system. Browser data clearing removes unsynchronized changes. Opening the app online once is required before offline use; cloud sync requires an online signed-in session.

Email/WhatsApp/SMS composers personalize templates and save drafts/follow-up tasks; users complete delivery in their messaging app. No external messages are sent automatically, and manual sent status is unverified. AI text suggestions, integrations, subscriptions, industry filings and insurance enrollments remain illustrative.

Financial statements and charts share calculation models, with adjustable 13-week forecasts. Historical balances and revenue are illustrative demo figures, not accounting advice or a certified ledger.

## Build and checks
- Node 24: `node --test tests/workflows.test.mjs`
- `node build.mjs` creates dist/client and dist/server, plus dist/.openai/hosting.json.
- `node dev-server.mjs` is a local-only SQLite/D1 test adapter and is not deployed.
- Source assets are dist root files; generated output is ignored by Git.
- The live app.novatekbusinesssolutions.com site is not modified.


## Unpublished revision — September 23, 2026

User requested review before any publication. Do not push/deploy this revision, replace the live landing page, or change site audience without that review and approval.

Open http://127.0.0.1:4173/review.html while the local server is running. The review page embeds the real app at desktop, tablet, 390px phone and 320px small-phone widths. It is not a screenshot simulation. Its links stay local when running on localhost.

Reconciled the complete readable history of “Logo attachment update” and its Development Infrastructure reference with later requirements. Added 12 translated landing Workspace entries, preserved eight feature cards, restored brand tagline and mobile bottom navigation, drawer keyboard/focus handling, touch targets, fluid forms, table containment, quick actions and prominent AI access. Added discount-before-tax and notes to quotes/invoices. Remaining production acceptance gaps are listed in landing/launch.html.

Proposed launch pricing is $29/$59/$99 monthly or $290/$590/$990 yearly. Sandbox product and price IDs are in worker/stripe-sandbox-prices.json; no application secret is stored there. Stripe checkout, webhooks, paid entitlements, referral credit ledger and customer portal are not wired. The old client plan field remains demonstration data only.

/api/billing is an OWNER-ONLY test API using the existing trusted host authentication. It records a single non-resettable seven-day test, caps simulation actions at 50, deduplicates retries and uses atomic compare-and-swap updates. This is not public signup defense or a real AI billing endpoint. The test does not impose billing locks on the offline demonstration. Public auth, tenant isolation, CAPTCHA, throttling, webhook verification and quotas on real costly operations remain launch gates.

Privacy/terms/cancellation/referral/AI/sensitive-data notices are review drafts, not a compliance guarantee. Only synthetic documents are appropriate in the preview. No new Supabase project or regulated storage has been provisioned. US confirmed; Haiti under consideration. Contact address supplied by owner is included.

Verification: 11 workflow tests pass including sync isolation/conflicts, financial reconciliation, extraction parsing, catalog preservation, trial authentication/restart denial/cap/replay/concurrency/expiry, and discount rounding. Browser checks cover small-phone quote layout/calculation, menu navigation, tablet forecast, annual billing review, trial deduction, and Haitian Creole Workspace labels. Full localization and real-device camera/network testing remain separate acceptance work.


Team plan added for local review: 10 users, $179/month or $1,790/year, 50,000 contacts, 3,000 AI actions/month and 40 GB standard storage. Shares all Business features and existing sensitive-data restrictions. Team is not configured in Stripe yet; publication and external activation remain pending owner review. Pricing cards use two columns on wider screens and one on phones.


Launch scope revised at owner request: retain the insurance industry only for basic contacts and general sales; remove policy/enrollment/underwriting workflows and replace recommended insurance services with six generic sales/admin templates. Legacy generated insurance templates are excluded from active catalog views but not deleted; review retained records before any production migration. Strong restricted-use disclosures are linked from the workspace, profile and landing page. Medical records and PHI are prohibited throughout uploads, notes, communications, AI and integrations, including health attachments within tax/immigration files. No BAA is offered for this initial product; this is a scope restriction, not a guarantee of legal exemption or a reliable automated PHI detector. All changes remain local pending publication approval.


## Authentication and messaging revision (local review)
- Auth screens: `/auth.html?mode=signup`, email/password, PKCE, verification, password recovery, Google/Apple/Microsoft provider hooks, then business onboarding. Pinned Supabase JS 2.117.1, bundled locally.
- `.env.local` (ignored) selects existing NovaTek AI Cloud, project tuftsqnxycnpzragacxp, and uses only its publishable key. No service-role secret used. Default dev server remains demo mode until launched with this environment file.
- Auth mode verifies each API bearer token against Auth, rejects anonymous/unverified users, isolates workspace rows by verified user ID, and namespaces local caches. Profile storage uses the preview database, not the existing Supabase business tables. Existing builder tables/entitlements are untouched. Team membership and secure document storage are not activated by this authentication change.
- Auth sessions use sessionStorage and clear on tab closure; signed-in workspace reload currently requires online verification. Already open workspaces can still save offline. Persistent encrypted offline account access is not implemented.
- Configured: exact localhost callback http://127.0.0.1:4173/auth.html, preserving existing builder URLs. Required: custom SMTP; Google Cloud OAuth app; Apple Developer Sign in with Apple service/key; Microsoft Entra app; exact production callbacks only after publication approval; server password policy/rate limits/CAPTCHA and real end-to-end verification tests. Apple web secrets require ongoing renewal.
- No provider login, email delivery, or user creation has been tested end-to-end yet. Do not claim those are operational. No live publication or real charge.
- Pricing includes proposed minimal messaging quotas and review-only extra-use calculator. See `/landing/messaging.html` and owner market survey `/landing/launch.html#messaging-research`. Backend usage enforcement and payment top-ups remain unimplemented; outbound messaging itself is not connected.

- Owner exemption: verified Supabase user e147d871-5e67-491a-b0db-77d407fd311b (johnnyjeanbaptiste1@gmail.com), already owner/unlimited in existing Supabase entitlements; pin this ID through server NOVATEK_OWNER_USER_ID. No customer-controlled role claim grants this exemption. No NovaTek subscription or plan quotas; actual provider costs and security/technical caps remain.
