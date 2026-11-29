# NovaTek translation verification

Verified locally, 24 September 2026. No deployment performed.

## Implemented
- 789 shared interface translation entries in French, Haitian Creole and Spanish, with English as the source language.
- Shared language preference across landing page, contact form, onboarding and workspace; changes propagate to open tabs on the same origin.
- Landing pricing cards translate after dynamic insertion, without changing amounts or plan identifiers.
- Native dropdown values remain stable when their visible labels change.
- Generated message subject, body and signature update when the recipient language changes. Custom edits remain untouched.
- Inquiry templates use the selected interface language. Custom inquiry text is preserved.
- Numbered invoice controls and accessibility labels translate.
- Offline cache revision updated.

## Browser checks completed
- Seven creation dialogs in each of four languages (28 checks): expense, payment, client engagement, deal, appointment, project, invoice. Each opens with the expected translated heading and original field count.
- Landing headline and dynamically rendered pricing description/unit in all four languages.
- Contact form heading, reason selection, generated subject and generated message in all four languages; stored reason stays unchanged.
- Business setup heading and industry selection in all four languages; industry value stays Retail while its label translates.
- French interface with Spanish immigration document request: Spanish subject, greeting, selected passport-document name and closing verified.
- Generated request switched to Haitian Creole: translated subject, greeting and closing verified.
- Manually edited message switched to English: custom text preserved and English signature applied.

## Boundaries
This verifies the flows listed above, not every possible screen or legal-review page. Customer records, free-form text, existing document summaries and official catalog/form titles are not automatically translated. Arbitrary-text AI translation and live automated delivery remain separate connection work. This update does not activate billing or send messages.
