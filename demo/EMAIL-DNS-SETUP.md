# NovaTek email verification — pending DNS setup

Sender and reply address: info@novatekbusinesssolutions.com

Sender display name: NovaTek Business Solutions

Resend domain was created on 24 September 2026. All four provider-issued DNS records were saved successfully in IONOS with a one-hour TTL on 24 September 2026. Verification was requested. No SMTP credentials have been saved and no email sent. Sending cannot be considered operational until DNS verification and an authorized delivery test pass. Existing root-domain MX records must remain intact so the current inbox continues receiving mail. Inspect records for conflicts before adding anything. Do not replace an existing SPF record blindly.

## Provider-issued DNS records

All names are relative to novatekbusinesssolutions.com. TTL: Auto.

| Type | Name | Value | Priority |
|---|---|---|---|
| TXT | resend._domainkey | See exact public DKIM value below | — |
| MX | send | feedback-smtp.us-east-1.amazonses.com | 10 |
| TXT | send | v=spf1 include:amazonses.com ~all | — |
| CNAME | rsend | send.forge.rmta.net | — |

Public DKIM TXT value (one line; not a secret):

```text
p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQCmjXja+kSNxYZKxFuWSSNQKsIy6shFmVcu1N5U0tgQTtwvVBCp4NYlfXSdh9RHh6iazPdd6cKwmbpkY5WETPD+N8ASNbRuDj1cLhrdJqkk4XjMwk6AjsaFoPM7WSvXyw0CQlTLy+1Pgbz6wguaNdcnu3kF/EDlR5joMmkbeasoSwIDAQAB
```

After DNS verification, configure Supabase custom SMTP and domain-scoped sending credentials through secret storage. Do not use the mailbox password or paste an API key into chat. Review existing DMARC policy and sender alignment before sending. Open/click tracking is disabled. Resend receiving is disabled; replies continue to the existing mailbox.

Next: IONOS login → inspect authoritative DNS → add missing non-conflicting records → verify domain → configure SMTP → authorized email-verification test → delivery/bounce/suppression handling and rate limits.


Audit update — September 24, 2026: Resend reports the domain and all four records verified. SMTP/app sending credential is still not configured; no delivery test has been performed.
