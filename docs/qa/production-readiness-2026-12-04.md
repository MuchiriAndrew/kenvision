# Production readiness review — 4 December 2026

Verdict: suitable for review; not ready for customer applications, payments or student access.

## Confirmed launch blockers

1. Turnstile secret and site key are unset. Live same-origin empty validation probes to login, enquiries, applications and forgot-password return 503 “Form protection is unavailable.” No submissions or accounts were created. This blocks customer enquiries, applications, student login and password recovery.
2. RESEND_API_KEY is unset. Emails use the preview/log adapter; invitations, resets and confirmations cannot be accepted as delivered. Configure the sender/domain and test actual delivery.
3. Public CMS settings still contain TO CONFIRM for M-Pesa number and account name. Obtain the approved details before accepting payments.
4. Published policies explicitly say final wording is pending client approval. Approve cancellation/refund/privacy and payment terms before launch.
5. Schedule data remains the imported/example schedule pending client approval. Confirm dates, fees, venues, deadlines and capacity. One homepage-featured generator intake already has a 2 December deadline and correctly reports registration closed; reconsider featuring closed registration as an upcoming opportunity.

## Passed today

- 11 public routes at 1440 and 375 pixels: no horizontal overflow or broken images. Original asset URLs and main headings present. Public editorial pages have descriptions and correct mkbuilds canonicals.
- All 32 distinct internal paths/query links collected from these pages returned 200, including all 17 intake pages.
- Mobile navigation opens/closes. Discipline selection updates the URL. Hero assets remain available (playback/reduced-motion behavior tested in the preceding release).
- Public health endpoint 200; CMS login renders and redirects to the public HTTPS login URL. All three containers healthy with no restart during this review.
- Anonymous auth/portal/file endpoints return 401 and private/no-store. Unknown certificate returns 404; unknown page returns 404.
- Homepage HSTS, CSP, framing and MIME-sniff protection present. robots.txt and sitemap return 200; login has noindex. Sitemap excludes application/login/portal routes.
- Nightly backup from 4 December exists and restored into a separate temporary database. Counts matched: users 3, students 2, enrollments 3, pages 29, media 30. Temporary database removed.
- Server disk 55% used with 67 GB free; approximately 2.7 GB memory available at inspection.

## Remaining checks and improvements

- Full successful customer journey remains blocked: application → email → staff payment confirmation → student sign-in → entitled download/certificate. Re-run after real integration configuration using explicitly marked test records.
- Confirm final client domain and both CMS/site URLs before launch; current deployment is mkbuilds and canonicals use it. CMS login guidance currently points students to kenvisiontechniks.com/login, not this deployment.
- Recurring off-server backup replication needs a destination. Manual off-server release backups exist; same-host nightly backups alone are insufficient for host loss.
- Analytics domain and SENTRY_DSN are unset in the inspected environment files. External uptime/alerting was not verified. Confirm operational ownership and alert destinations.
- Production Lighthouse/Core Web Vitals and real iOS/Android testing remain outstanding. Earlier local Lighthouse scores do not establish current production performance.
- Confirm super-admin credential rotation and least-privilege staff accounts with the owner; credentials were not exposed or reset during this audit.
- Verify page lacks a description/canonical in the inspected DOM despite being indexable/in the sitemap. Add these before search launch. Login/application pages are noindex, so missing marketing metadata there is not a launch blocker.
- Recent CMS logs include 404 errors and an invalid server-action request. No matching failing main route was reproduced; establish monitoring rather than treating all log errors as harmless.

Scope: read-only browser/server review except non-persisting validation probes, temporary backup-restore verification, and this report. No customer data, credentials or deployment configuration changed. Staff authenticated workflows, successful payments, email delivery and cross-student access were not re-tested today; prior release acceptance results are recorded separately.
