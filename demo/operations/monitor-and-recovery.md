# Independent monitoring and replacement-host acceptance

Status: probe prepared; no independent monitoring service has been activated by this release.

## Monitoring configuration

- Public probe: `https://demo.novatekbusinesssolutions.com/api/health`
- Expected HTTP 200 and JSON `{"status":"ok"}`; reject redirects, timeouts and any other body/status.
- Interval: five minutes, timeout ten seconds, alert after two consecutive failures; notify recovery after two successes.
- Run from a provider independent of the application host, ideally two regions.
- Send alerts using that provider's own delivery system to the owner's verified address. Do not route outage alerts through NovaTek itself.
- The probe checks database availability and whether the enabled five-minute scheduler completed within fifteen minutes. It reveals no business records or error details.
- Check public `/auth` and landing page separately. The probe does not certify login, private files, payment delivery, backup freshness or SMS/WhatsApp.
- `node operations/external-probe.mjs` is a one-shot check. It is not a scheduler or alert subscription.
- Before marking monitoring verified: simulate failure on a disposable endpoint, confirm receipt of an alert and recovery notice, then restore the normal target. Never deliberately stop production for this test.

## Replacement-host drill

The earlier independent database/private-file restore and isolated application boot are evidence of partial recovery. They do not establish full production failover.

1. Choose a separate owner-controlled host and isolated database/object bucket. Keep restored business records private. Do not overwrite production or publish restored files as static assets.
2. Deploy the exact recorded source commit and its matching build. Restore the encrypted backup using the separately stored recovery key, and compare table counts and object hashes to the signed/export manifest.
3. Install required provider credentials through the target host's secret manager. Never copy secrets into the source archive. Keep sending, scheduled jobs and live checkout disabled while both hosts exist.
4. Configure the temporary recovery origin with the existing authentication provider and validate owner sign-in, two-factor step-up, access denial for another tenant, private document retrieval and a disposable fictional record write/read.
5. Verify provider connections read-only. Replay only isolated sandbox billing and message events; prevent duplicate real jobs, charges, emails or messages.
6. Verify TLS and custom-domain routing on a designated recovery test hostname. Keep current production DNS unchanged until a specific cutover is approved.
7. Record recovery time, backup age, test results and rollback steps. A successful login, private-file read, isolated write, provider checks and domain/TLS verification are required before calling this a full replacement-host pass.

No new hosting or monitoring subscription, charge, customer payment or real refund is authorized by these files.
