# NovaTek operations and recovery

## Background jobs

The Supabase job `novatek-business-background-v1` calls the authenticated `/api/internal/scheduled-tick` endpoint every five minutes. The random credential stays in Supabase Vault. The application stores only its SHA-256 fingerprint. This credential cannot export data, change business records directly, create arbitrary jobs or bypass sending restrictions.

Each five-minute window has a unique run ID, a database lock and a persisted result. Repeated calls cannot repeat the same window. Interrupted and failed work remains visible. Due workflow events are independently deduplicated. Failed windows are retried in the next window, with per-owner ordering to avoid permanently starving another business. The existing email outbox is checked only if its separate scheduler flag is enabled; paid sending remains disabled.

Service & recovery shows health only after an actual completed timer invocation within 15 minutes. This is observational health, not a guarantee of continuous availability. The Supabase scheduler depends on that project remaining active. Check both cron.job_run_details and net._http_response: a successful cron SQL call alone does not prove HTTP completion. Never print request headers or Vault decrypted values when checking logs.

Enable or pause only this named job using cron.alter_job. Do not alter the Business Builder jobs, credentials, authentication redirects or other schemas.

## Full application database recovery

The owner can also choose **Verify isolated database restore**. This restores actual exported tables and indexes into temporary, uniquely named tables in the same hosting database, compares every value, checks relationships, removes only those test tables and records a verification report. It does not overwrite source tables. This proves the application restoration path on the current host, not independent recovery after the hosting account is lost.

1. As the NovaTek platform owner, open More → Service & recovery → Check service readiness → Download full application database.
2. Keep the JSON backup in secure storage outside the hosting service. It contains private records across businesses. Do not email it or place it in the public web assets or source repository.
3. Run `node ops/restore-drill.mjs BACKUP.json NEW-TARGET.sqlite REPORT.json` in a protected local workspace. The target must not exist. The tool restores the exported schema, rows and indexes, checks relationships and SQLite integrity, and compares every row. No production connection is used.
4. Pair the backup with the exact saved application version and its source/build archive. A database export is not a source-code backup. Restore the matching build into an isolated hosting environment with outbound jobs, email, SMS, AI and payments disabled.
5. Verify the restored application, owner/team/customer access isolation, contacts, quotes, invoices, payment balances, HR, branches, portal decisions and delayed workflows. Review pending sends before enabling any outbox to prevent resending old work.
6. Separately verify Supabase authentication recovery, uploaded objects, provider credentials, custom domain/DNS/TLS and hosting-account access. The current database export cannot recover these external services.
7. Record observed recovery time and the newest recovered record timestamp. Do not label full hosting recovery verified until all checks pass.

The export uses one D1 transaction for a consistent snapshot. It includes all application tables with the novatek_ prefix and explicit indexes. It excludes recursive business-snapshot archives, hosting backup archives, D1 internal tables, authentication, uploaded media, secrets and infrastructure settings. Bounds are 100 tables, 20,000 rows per table and 24 MB total; exceeding a bound fails instead of silently truncating. It is an application-data export, not a provider-native D1 disaster-recovery snapshot.

## Evidence and remaining hosting boundary

Automated tests restore fictional multi-business data into an empty isolated database and detect corrupted content, orphaned relationships and unsafe schema input. These tests do not certify recovery of the current live hosting account. Supabase's daily backup is a separate backup of its database; it does not automatically include the application's D1 database or Sites build. Never restore over the live Supabase project as a test, because it is also used by Business Builder.
