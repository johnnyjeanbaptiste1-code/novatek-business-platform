# Catalog and message update — 2026-10-08

- Service, marketing and internal message pickers offer editable templates in English, French, Haitian Creole and Spanish, plus a blank draft. Changing purpose filters the options without deleting custom text.
- NovaTek's verified owner workspace uses the platform logo and contact information when its business identity is NovaTek. Other businesses retain their own profile branding, including other businesses operated by the platform owner. Email and internal previews show the appropriate identity; hosted HTML email carries the logo and contact details. Text-only channels cannot display logos.
- Products & services → New item / service now includes a barcode/SKU lookup panel. Catalog scan/upload lookup uses the same service. Local SKU/barcode matches are scoped to the current industry and active catalog. Existing products open for review rather than creating duplicates.
- Valid UPC/EAN codes can query Open Food Facts' free universal API, including its partner product databases. No API key, subscription or paid fallback. Public data may be incomplete. Only barcode and language leave the platform; authenticated requests are origin-checked, throttled, timed out and response-bounded. Provider redirects are limited to the four approved databases.
- Suggestions populate blank name, barcode, SKU, brand and package-size fields. Price, cost and stock are never taken from public data. Source/license attribution is retained. Edits made during a lookup and closed forms are protected from late results.
- Offline/SKU-only/unknown-product cases remain manually editable. The fictional demo keeps external operations disabled. Provider quotas and outages cannot prevent manual catalog entry.

Validation: full 604-test suite passed before final branding adjustments; 23 focused UI/model/branding tests and 24 delivery/scanner regression tests passed afterward. Production build passed. One read-only public API lookup returned the expected product. No messages, payments, provider upgrades or allowance changes were made.

API reference: https://github.com/openfoodfacts/openfoodfacts-server/blob/main/docs/api/tutorials/scanning-cosmetics-pet-food-and-other-products.md
Data license: https://opendatacommons.org/licenses/odbl/1-0/
