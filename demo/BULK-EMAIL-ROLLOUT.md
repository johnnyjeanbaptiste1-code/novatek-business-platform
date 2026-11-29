# Guided business communications — October 8, 2026

## Implemented

The Communications Center now opens the group-message workspace by default. The guided flow is Audience → Message → Preview → Review and schedule. Dropdowns choose customers, active employees, saved groups, selected people, email/SMS/WhatsApp, service/marketing purpose, templates and message language. Contact search, checkboxes, duplicate/fax filtering, recorded channel preferences, marketing permission, and opt-outs are applied. Internal HR announcements retain their existing permissions and workflow.

English, French, Haitian Creole and Spanish templates can populate immediately when text is untouched. Explicit Use template replaces edits. Personalization supports name, first name, business and email. Preview shows the selected recipient, business identity and reply address. Custom text is not automatically translated. Save drafts preserves wizard state in the business workspace.

Saved groups and permission-source records belong to the authenticated business. Sender identity comes from protected configuration; company logo, mailing address and Reply-To come from the synchronized profile. No customer can set another business owner ID. Email uses the approved platform sender with the subscriber's display name and Reply-To. Mobile senders must be uniquely assigned to a business.

Attachments support PDF, PNG and JPEG, up to three per message, 1 MB each and 10 MB stored per business. They receive active-content screening, optional configured scanner checks, owner-bound encryption, ownership checks, rename/delete controls, and recovery export/independent-restore support. Queued attachments cannot be renamed or deleted until pending messages are canceled. This is not a claim of antivirus certification.

Campaign enqueue reserves all recipients and allowances atomically. Idempotency prevents duplicate submissions; an ambiguous provider timeout is recorded as uncertain and is never automatically resent. Messages are processed individually by the existing background scheduler. Schedules are limited to seven days. Still-queued messages can be canceled. Searchable server history includes failures and provider acceptance/delivery status; it shows the most recent 100 matches.

Email carries an unsubscribe footer and List-Unsubscribe / List-Unsubscribe-Post headers. A GET does not unsubscribe (mail scanner protection); explicit POST and provider one-click POST do. Signed existing Resend webhooks suppress bounces and complaints. Signed Twilio inbound STOP and delivery-status endpoints are implemented with account and unique sender ownership validation. START does not silently erase a business opt-out. Consent and address changes are checked again before dispatch.

## Allowances and deferred pricing

No live messages or test emails were sent during development. No provider settings, credentials, plans, paid services, runtime environment variables or audience access settings were changed.

BULK_EMAIL_ENABLED remains unset/false. All group channels remain disabled until provider access, actual remaining allowance, pricing and zero-spend safety are explicitly verified. The interface says Not verified for unknown prices and offers drafts. A template, test-send button or queue implementation does not mean live delivery is activated.

Each business defaults to a 20-recipient daily / 600 monthly reservation cap, which may be lowered to zero. The existing platform-shared daily reservation cap remains 20. Canceled/blocked reservations count. Dispatch also enforces the current business daily/monthly limits and a shared group sending-day cap, so scheduled reservations cannot accumulate into an unbounded sending day. Spending is hard-capped at zero; unknown prices or positive estimates cannot enqueue. SMS estimates account for GSM/UCS-2 segments including the STOP footer. These safety caps are not provider plan entitlements.

Protected COMMUNICATION_PRICING is a per-channel object whose entries require verified:true, currency:USD, and an integer unitMicros. Do not set verified:true merely to unlock sending. Free allowance and provider overage controls must be checked first. COMMUNICATION_SENDERS is a protected per-business map for approved SMS/WhatsApp addresses. WhatsApp requires an approved template ID and an exact matching body; edited or personalized templates cannot be sent through that route until their approved configuration supports them. Mobile attachment delivery is not enabled.

## Remaining activation work

1. Verify actual account allowance and prices for each provider without purchasing or changing plans. Hostinger campaign allowance is separate from the platform's Resend allowance.
2. Confirm approved sending identities, current account admission, live scheduler health and the zero-spend policy. Configure signed provider callbacks only after review.
3. With explicit recipient authorization, enable a narrowly controlled test and confirm actual receipt, branding, replies, unsubscribe/STOP, bounce/failure events and cancellation.
4. Enable broader group sending only after those checks pass. Disable BULK_EMAIL_ENABLED to block queued group delivery again.

## Verification

Full platform tests and build are required for this release. Focused mock-provider tests cover audience filters, translations, previews and saved drafts, atomic reservation/replay, business isolation, rate gates, test-inbox routing, scheduling, late opt-outs, changed allowance, encrypted attachments and independent restore, and signed STOP handling. No production delivery is claimed by these tests.
