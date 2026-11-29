# Workspace synchronization boundaries

Team membership comes from accepted invitations. Team & roles reads current branch grants, including assigned locations and revocation, instead of maintaining editable demo roles. Branch access remains the only branch permission editor. Vendor-only grants remain separately scoped and are displayed in the directory when applicable. Revoking membership blocks branch and vendor endpoints.

Company entities: Vendor entity directory. Catalog and customers: workspace master records, projected by stable source ID into branch operations. Company prices refresh from the catalog; approved branch overrides stay scoped. Archived/deleted master records are excluded from active selections. Financial documents keep historical snapshots.

Related customer records require their own branch assignment. Sharing a customer does not share every invoice, quote, message or project associated with that customer. Unassigned records remain owner-visible. Existing records supports assigning customers, quotes, invoices, expenses, orders, projects, tasks, messages and onboarding packages. Records cannot be assigned across legal entities.

Work and coordination use source references rather than duplicate task copies. Handoffs move responsibility and open linked coordination tasks; completed work and financial history stay in their original branch. Reports project source financial records once; currencies/entities are not silently consolidated.

Cloud updates reject stale writes and preserve conflicts for review. Offline transactions use account-specific queues and idempotency keys; rejected operations require review. Team information refreshes on page entry, explicit refresh and returning to the tab. Branch projections refresh on navigation or Refresh; this is not a real-time push subscription.

External provider connections remain separately authenticated and subject to existing paid-service locks. This change does not provision or activate payment, accounting, email, SMS, AI or other provider subscriptions. Provider delivery and settlement still depend on their configured integrations.

Validation: automated domain/API tests cover membership revocation, owner isolation, branch/entity restrictions, master updates, handoffs, financial projections, offline retries, conflict handling and paid-service gates. This is a core workflow audit, not a claim of exhaustive testing of every external service or future module.
