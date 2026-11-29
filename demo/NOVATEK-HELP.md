# NovaTek help chatbot

Added October 11, 2026 to the public landing site and the authenticated/demo workspace.

The floating **NovaTek help** button offers typed questions, a complete topic picker, prepared answers and Take action controls. It is a knowledge-based support chatbot, not a generative language model. No external AI service or subscription was added. Hosting remains on the existing plans.

59 reviewed topics cover company identity, public contacts, services and industries, trial, billing, setup, branding, CRM, documents, Non-Lawyer Immigration Services, invoices, payments, communications, stock, POS, restaurant workflow, renewals, team permissions, offline work and troubleshooting. 25 topics have English, French, Haitian Creole and Spanish answers; additional detailed FAQs are in English and explicitly labeled when another language is selected. Missing or ambiguous answers lead to clarification or support rather than invented facts.

Knowledge is in `dist/novatek-help-knowledge.js`. The matching logic is in `dist/novatek-help-model.js`; UI and isolated styles are `dist/novatek-help.js` and `dist/novatek-help.css`. Public-site copies live under its `public/` directory. Keep both copies synchronized when editing content. Review facts and provider availability before changing claims. Do not copy customer data, private plan exceptions, provider keys or operational credentials into this public corpus.

The guide and public FAQ source were reviewed, with older assumptions of live bulk email/SMS/WhatsApp replaced by setup-dependent descriptions. Current price details are requested from Billing/support instead of promised from a stale catalog. Checkout, card-reader charging, refund and actual message delivery are explicitly distinguished from drafts and recorded transactions.

Questions and history stay in tab memory (last 30 entries), disappear on reload/clear and are not sent to an API or stored. Basic secret-pattern detection rejects obvious secrets, but users are still asked not to enter private information. There is no attachment collection. Support email opens a mail draft with the user's optional note only after an explicit action; the user must send it. Phone actions use NovaTek's public number. Workspace actions check existing menu permissions and navigate; they never execute financial or messaging mutations. Existing Ask NovaTek is unchanged and remains the destination for supported account-record questions.

The help module is in the offline shell; public website use initially requires downloading the site. Update both the service worker and offline readiness version when changing workspace assets.

Validation: knowledge/unknown-question/secret/permission/URL tests, whole workspace regression suite, and headless browser acceptance on the actual local landing and fictional workspace. Browser checks include desktop, 390px mobile, four UI languages, unknown questions, text injection, navigation, support note, Escape and clearing. No email or payment was sent during testing.

## Coverage correction — October 11, 2026
Help now loads independently through novatek-help-entry.js on 22 workspace, sign-in, account and public information pages. It does not wait for account initialization. Action links still use existing workspace permissions. Printable engagement source is unchanged; chat is hidden for printing.
