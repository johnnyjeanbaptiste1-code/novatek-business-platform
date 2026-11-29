# NovaTek Business Management Platform source archive

Read-only export of the two successful ChatGPT Sites deployments verified on November 29, 2026.

| Directory | Live domain | Sites version | Git commit |
| --- | --- | --- | --- |
| `demo/` | https://demo.novatekbusinesssolutions.com | 151 | `99634185562f322cd932fc533e77f96e99387c80` |
| `app/` | https://app.novatekbusinesssolutions.com | 54 | `f50f733d9d5443419d8b873005a3a9d29b0a2bf9` |

## Source layout

- `demo/dist/` is the checked-in browser source and static asset tree. It contains HTML pages, CSS, JavaScript, images, PDF and OCR assets, tutorial media, the web manifest, `sw.js`, and offline and sync modules.
- `demo/localization/` contains translation tables and assembly tools. Additional locale resources are in the browser source.
- `demo/worker/` contains the application’s Cloudflare Worker entry point, API handlers, auth, sync, background jobs, integrations, and maintenance handlers. `demo/auth/` contains the browser auth entry point.
- `demo/db/schema.ts` and `demo/drizzle/` contain the D1 schema, six SQL migrations, and migration metadata. Some tables are created or updated by Worker modules at runtime. `demo/ops/supabase-scheduler.sql` is the checked-in Supabase SQL setup for Cron, Vault, and the scheduler's call to the Worker.
- `demo/ops/`, `demo/operations/`, `demo/recovery/`, and `demo/scripts/` contain the operational, monitoring, restore, and maintenance tools. `demo/dist/maintenance.html` and `demo/worker/maintenance.js` are the maintenance interface and backend.
- `app/app/`, `app/components/`, and `app/lib/` contain the marketing site, its root route, legacy page, styles, and locale handling. `app/public/` contains static assets and multilingual help pages. `app/scripts/` and `app/build/` contain build and local runtime tooling. The app’s main database schema is an empty starter. The example database code under `app/examples/` is reference material.
- Each project includes its checked-in configs, lockfiles, documentation, and tracked test or QA assets. This archive omits Git history, ignored local state, separately generated deployment bundles, and production records or uploaded objects.

## Hosting and build flow

Both custom domains are wired to separate public ChatGPT Sites projects. Sites builds and serves them using Cloudflare's Worker runtime. The repository manifests in `.openai/hosting.json` retain their original project identifiers and binding declarations. Use isolated projects and test credentials for any restore or rehearsal.

- **Demo.** `npm ci` installs dependencies. `npm run build` uses esbuild and assembles the browser assets in `dist/client/` and the Worker in `dist/server/`. The build embeds HTML in the Worker for route handling. The hosted Worker binds D1 as `DB` and R2 as `CASE_FILES`. See the repository README and `ops/RECOVERY.md` for local development and recovery details.
- **App.** Uses Node 22.13 or later and the pnpm version pinned in `package.json`. The build runs through Vite/Vinext and generates the Cloudflare Worker and static assets. Its Sites manifest declares no D1 or R2 binding, and its Sites project reported no configured environment entries. The published landing page links users to the demo for login and trial signup.

The export was checked against the Git commits recorded on the deployment versions. The archive was tested for ZIP integrity. No builds, scheduler scripts, migration scripts, or deployment commands were run against production.

## Outside services and configuration

| Service | Use in the source |
| --- | --- |
| ChatGPT Sites and Cloudflare | Hosting and Worker runtime. D1 stores demo workspace data, and R2 stores case files. |
| Supabase | Demo authentication, plus SQL setup for a scheduled callback using Supabase Cron, Vault, and HTTP. Google, Apple, and Microsoft provider hooks are in the auth flow. Provider-side OAuth credentials live in Supabase. |
| Stripe | Subscription checkout, billing portal, webhooks, merchant collection with Connect, and optional Terminal code. Price and product identifiers in tracked configuration are references. |
| Resend | Email delivery and webhook verification. The sender address and DNS setup are described in the demo repository. |
| Retell AI | Voice agent integration. |
| Geoapify and Open Food Facts | Address search and catalog lookup. |
| Twilio, Plaid, and upload scanning | Optional code paths for messaging, bank feeds, and file scanning. The source alone does not establish that these paths are enabled in production. |
| jsDelivr and Google Fonts | Browser-side external resources referenced in the source. |

`demo/.env.production.example` lists the deployed variable **names** and additional source-defined credential placeholders. The placeholders require values from the appropriate provider. `demo/.env.example` is the repository's local example. The archive carries no production secret values. Reserved fake strings in tests exercise credential detection and validation.

### Supabase coverage

The checked-in database migrations are for **D1**, the application database. The ZIP includes the Supabase scheduler SQL and integration code available in the deployed source. The Supabase account available for this export did not expose the project configured by the demo deployment. A live Postgres schema dump, migration history, and provider-hosted Edge Function snapshot could therefore not be retrieved or verified. No missing schema objects or migrations have been reconstructed.
