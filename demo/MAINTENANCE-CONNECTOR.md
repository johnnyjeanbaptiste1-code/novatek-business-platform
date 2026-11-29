# NovaTek Maintenance connector

Owner interface: `/maintenance.html`, linked from Service & recovery for platform owners.

This is a maintenance workflow and ChatGPT/Codex MCP connection, not an embedded generative chat or an autonomous production-code editor. It makes no OpenAI API calls. Existing ChatGPT/Codex plan limits and ordinary hosting allowances still apply. Device keyboard dictation can enter a report; the application does not record or transmit audio.

## Owner setup

1. Sign in to the NovaTek platform owner account with its authenticator.
2. Open Service & recovery → Open owner maintenance.
3. Install/connect the Site-generated NovaTek Maintenance plugin in ChatGPT/Codex. Sites provisions it when the `mcp` capability is deployed.
4. Choose Prepare connection, review the scope, select consent, and create a ten-minute one-time connection code.
5. Copy the generated instruction into your own ChatGPT/Codex chat with that plugin enabled. It calls `novatek_maintenance_connect`. Refresh the platform to confirm Connected.
6. Save an issue and copy its repair instruction. ChatGPT/Codex can retrieve the report and safe diagnostics, work on source through separately authorized development tools, then submit a proposal.
7. Review the change details, test evidence and rollback plan. Approve only that exact proposal. After actual implementation, the agent records evidence; verify the issue yourself before marking it resolved.

The connector cannot access subscribers' records, read keys, execute arbitrary commands, make payments, change credentials, or deploy source. It cannot guarantee a fix for every problem. Platform outages and third-party failures may require work outside NovaTek. A new proposal requires a fresh owner approval. Connection access can be revoked immediately from this page.

## Deployment

- Preserve the current public Site audience; the private maintenance API uses the existing Supabase platform-owner ID and requires AAL2 on every request.
- Set `NOVATEK_MAINTENANCE_SITES_MCP=true` **only in the Sites deployment**, where Sites authenticates the `oai-authenticated-user-id` header. Default is disabled. Do not copy this flag into replacement/self-hosted servers. Those servers must strip untrusted identity headers.
- `/mcp` exposes discovery without private data. Tool calls require Sites identity and an explicit owner-generated pairing grant. A successful connection binds the Site-scoped caller ID, not an email supplied by the caller. Codes are hashed, expire after ten minutes and are atomically consumed.
- Existing businesses' operational data and provider configuration are untouched. New D1 tables are `novatek_maintenance_issues` and `novatek_maintenance_connections`, created on first authorized use.
- Reports are manually supplied, length-limited, reject common credentials/identifiers, remove email addresses, and strip URL queries/fragments. Redaction is defense in depth, not a substitute for excluding private customer information.
- MCP report contents are untrusted task data. They do not grant new access or override owner approval, source-control or deployment rules.
- Issue revisions enforce optimistic concurrency. Report creation uses a client UUID for retry safety. Proposals require summary, change details, test evidence and rollback instructions. Implementation records require the approved revision and a source commit. Completion remains an owner verification step.

## Agent workflow

Read report and diagnostics → open current Sites source → reproduce → scoped edit → run relevant tests → `novatek_maintenance_propose` → wait for owner approval → re-read approved report and verify source matches proposal → publish via authorized Sites workflow → verify live behavior → `novatek_maintenance_record_result` → owner confirms resolution. Do not claim tests/deployment occurred unless actual tools prove it. Do not reuse approval after changing the proposed fix.

## Rollback

Redeploy the preceding saved Site version, or revert this feature commit and build. Remove `NOVATEK_MAINTENANCE_SITES_MCP` to disable connector calls. Disconnect in the owner panel to revoke an individual connection. Preserve report tables for audit history; no data deletion is required.

## Validation

`node --test tests/maintenance.test.mjs` covers owner authentication, MFA, origin enforcement, report isolation, idempotency, stale approvals, proposal lifecycle, pairing expiry/replay, caller binding, revocation, malformed requests, tool allowlisting, secret rejection and diagnostics with no provider requests.
