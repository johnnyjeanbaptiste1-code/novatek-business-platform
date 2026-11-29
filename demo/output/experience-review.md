# NovaTek user-experience revision

September 25, 2026 — local changes, not published.

## Changes

- Sidebar organized around Today, Dashboard, Business Guardian, Clients, Work and Money. User-selected shortcuts follow; other tools remain under an expandable More tools group. More and Settings remain accessible, with Settings last.
- Shortcut editor with Client work, Finance and Business overview starting layouts. Preferences persist on the device in the account-scoped storage key. These preferences never change permissions.
- Customer workspace with Overview, Work, Documents, Messages and Payments tabs. Existing linked records are reused rather than copied.
- Next-step card prioritizes overdue unpaid invoices, pending documents, open dated tasks and open quotes. Missing-document name matching is accepted only for a unique client name when the old engagement lacks a contact ID.
- Due dates and saved responsible person shown without inventing assignments. Explicitly unassigned work stays unassigned.
- Customer context retained for quote/invoice preparation and back navigation from related dialogs.
- Contact and financial forms group secondary fields under Additional details. Existing nonzero values remain expanded; invalid required fields automatically reveal their containing section.
- Today shows three common quick actions first, with remaining actions in an expandable group.
- Consistent customer cards, spacing, primary next-step action, readable status text, responsive layout and keyboard-operated tabs.
- English, French, Haitian Creole and Spanish interface labels. User-written content is preserved.

## Verified

- 191 automated tests passed; zero failures.
- Browser: sidebar navigation, saved shortcut persistence after reload, customer tab switching, keyboard navigation, selected-customer invoice creation without saving, back navigation, all four languages and 390-pixel mobile layout.
- No customer records created, no messages sent, no payments, no provider activation.

## Remaining

Live deployment remains pending because the earlier deployment approval service failed authentication. The hosted site has not changed. These improvements can be reviewed at http://127.0.0.1:4174/?view=CRM while the local preview server is running.

Focus presets customize navigation only; they are not new role permissions. The customer panel reads existing linked records and cannot infer relationships for unassigned or ambiguous historical data. Existing delivery, payment verification, signing and cloud-sync limitations still apply.
