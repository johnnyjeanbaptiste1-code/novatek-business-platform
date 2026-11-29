# Non-lawyer service overview — October 11, 2026

Implemented in the existing Non-Lawyer Immigration Services workspace (legacy internal industry ID: Immigration services).

- Service dashboard shows active work, due follow-ups, services with unchecked checklist items, and unassigned services.
- Each service shows its next administrative action, assigned staff, internal target date, and follow-up date.
- Open service shows a summary assembled from saved records, linked follow-up tasks, and follow-up planning history.
- Planning a follow-up creates or updates a linked open task; repeating the save does not duplicate that task.
- Existing contacts, onboarding, checklists, forms, portal, invoicing, and communications remain linked through dashboard shortcuts.
- No messages are sent by planning a follow-up. The summary is a deterministic record summary, not an AI or legal analysis.

Validation: build and syntax checks passed; two model tests passed; browser checks passed for overview, save, task deduplication, reload persistence, mobile page bounds, and absence of page errors.

Local fictional preview: http://127.0.0.1:4189/?demo=1&industry=immigration&view=Cases

This update is local and has not been deployed to production. It does not add background sending, legal research, legal advice, or government filing. Checklist marks represent staff tracking, not verification of document validity or eligibility.
