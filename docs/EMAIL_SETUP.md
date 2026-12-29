# Kenvision shared-hosting mailer

Updated 29 December 2026. The live CMS now runs `kenvision-stage-cms:20261229-live` in `/var/www/kenvision-staging`, with authenticated SMTP settings copied privately from the original production configuration. The dedicated `no-reply@kenvisiontechniks.com` mailbox remains on the shared hosting server. SMTP authentication passed during launch; no email was sent during this release. A test message was received during the original setup on 17 December.

Incoming mail is now independent of the website: MX targets `mail.kenvisiontechniks.com`, and `mail` is an A record pointing to `169.255.59.76`. Apex/www now serve the new website at `77.216.226.65`. SPF, DKIM, DMARC and other zone records were preserved. Temporary fixed-destination forwarding protects cached old mail addresses until its automatic cleanup on 30 December, 07:18:04 UTC. See [GO_LIVE.md](GO_LIVE.md).

The sections below document the original mailer setup and launch procedure. Current live SMTP credentials are in `/var/www/kenvision-staging/shared/cms.env`; do not edit the retained older stack expecting to change the live CMS.

## Hosting evidence

- `wp66.host-ww.net` resolves to the shared hosting server `169.255.59.76`.
- The Kenvision application server connected to that host on port 465 with certificate validation and authenticated the dedicated mailbox.
- Current SPF includes the hosting server/provider. Current inbound MX points to the website apex and `mail` is an apex CNAME. That works during the WordPress rollback but must be separated from the website address before the next website DNS cutover.
- Confirm the SMTP hostname against the mailbox's cPanel **Connect Devices** settings before activation. Never disable certificate verification to work around a hostname mismatch.

## Mailbox choice

The dedicated `no-reply@kenvisiontechniks.com` account is used for automated messages. Reply-to can point to a monitored business mailbox through CMS email settings. Its password is stored only in the root-owned runtime environment on the client server; it is not in this repository or documentation.

## Server configuration

Store the following only in root-only `/var/www/kenvision/shared/cms.env`:

| Variable | Purpose |
| --- | --- |
| EMAIL_TRANSPORT | Set to smtp |
| EMAIL_FROM | The authorised sender mailbox address |
| EMAIL_FROM_NAME | Kenvision Techniks |
| EMAIL_REPLY_TO | A monitored address, if desired |
| SMTP_HOST | Certificate-matching hostname from the provider |
| SMTP_PORT | 465 for implicit TLS, or 587 with mandatory STARTTLS |
| SMTP_USER | Full mailbox email address |
| SMTP_PASSWORD | Mailbox password; never put it in source/chat/logs |

SMTP uses authenticated TLS with certificate validation and TLS 1.2 minimum. An explicitly selected SMTP transport must not fall back to preview logging or Resend on failure. Connection/greeting/socket timeouts are bounded. No Ethereal test mailbox is created, and application startup does not require a live SMTP connection.

Site Settings → Email Settings controls staff notification recipients and reply-to used by business notifications. Ensure those addresses exist and are monitored. The authenticated sender and transport credentials are server configuration; keep the CMS sender fields consistent with them.

## Activation and verification

1. Mailbox credentials were installed privately in the root-only CMS runtime configuration and the reviewed SMTP image was activated on production CMS.
2. The CMS health check passed, authenticated SMTP succeeded, and an agreed test message was received at the mailbox.
3. A full customer enquiry/booking notification flow has not been exercised through the staging website; staging is deliberately configured for console-only email.

The adapter preserves HTML and text content, including action URLs. Booking emails use the Tumizi payment page when online collections are configured; they do not instruct customers to use an old manual account, and group totals include the trainee count. Transport success is recorded as sent, disabled delivery as logged, and rejection/failure as failed. SMTP acceptance alone does not prove inbox delivery. Failed sends can be retried using the existing staff actions after the cause is corrected.

Disabled-delivery logs contain only message subjects, not reset tokens, message bodies or recipient data. Secrets are included in the existing restricted configuration backups through shared/*.env.

## Before the future website cutover

The steps are in `docs/GO_LIVE.md`. `kenvision-go-live check` signs in to the mail server without sending anything, and `switch` copies these settings to the site going live.

The website and mail still share an apex DNS dependency. Before moving the apex back to the application VPS, pin the mail hostname to the shared host and point MX to that mail hostname. Preserve SPF/DKIM/DMARC and provider service records. Changing the website A record without separating mail routing could direct inbound mail to the application server instead of the shared mail host.
