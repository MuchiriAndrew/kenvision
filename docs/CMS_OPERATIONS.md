# CMS admissions and access

Mailer update (17 December 2026): shared-hosting SMTP support is built and tested, awaiting mailbox setup before production activation. See [Email setup](EMAIL_SETUP.md) for the current configuration and verification steps.

The staff back office is Payload Admin at `/admin` on the CMS origin. Configure `SITE_URL` and `CMS_URL` before deployment. The public site can reach the CMS privately with `PAYLOAD_INTERNAL_URL`; browser media still uses `NUXT_PUBLIC_PAYLOAD_URL`.

## Daily admissions

1. Open an application with a submitted payment. Verify its M-Pesa code against the actual statement.
2. Use **Confirm payment & grant access**, entering the received amount, currency, code, and date. The action creates or reuses the student and account, records payment, enrolls the student, and activates access in one transaction.
3. The student receives a single-use password setup invitation. Sending email requires a configured email transport; the Resend transport is implemented (configuration below).
4. If a payment cannot be matched, use **Reject payment**, with a reason.

Repeated confirmation of the same application does not create a second payment or booking. An M-Pesa code already recorded on another application is rejected. Group bookings require the named trainees before confirmation.

## Student access

Open a Student record's **Access** tab to set portal access, expiry, course entitlements, extra resources, booking permission, certificate download permission, and balance. Access changes are audited. **Suspend portal** takes effect on the next request. Staff can resend a password setup invitation after correcting an email or access issue.

Course material and certificate PDFs belong in **Files**, not public Media. Media is for website imagery. Authenticated download links use `/api/portal/files/:id` on the site; requests check active student access and resource/certificate entitlements before returning file bytes. Public uploads should never contain paid course material.

## Roles

- Super administrator: all administration, including users and roles.
- Registrar: admissions, students, training, and certificates.
- Finance: payment confirmation and reconciliation, with read access to admissions/student details.
- Editor: website pages, images, training content and non-payment site settings.
- Student: own portal records only; no Payload Admin access.

The old `admin` role remains compatible during the local data upgrade. Existing credentials are not printed by upgrade or verification commands.

## Release

Build both applications and run the A/B acceptance checks before deployment. Back up the database and upload directories before applying production migrations. Apply migrations to a fresh staging database first. Do not run development schema push on production. E/F public pages and content seeding are implemented; production infrastructure, content sign-off, real email delivery and manual device/staging QA remain in GO_LIVE_PLAN.md.


## Forms, email and portal configuration

Set the same random `CMS_FORM_SECRET` on Nuxt and Payload. This authenticates form forwarding; keep it server-only. Nuxt also requires `TURNSTILE_SECRET` and `NUXT_PUBLIC_TURNSTILE_SITE_KEY`; production startup rejects a missing CMS_FORM_SECRET; absent Turnstile configuration keeps protected submissions unavailable with 503. Set `PAYLOAD_INTERNAL_URL`, `NUXT_PUBLIC_PAYLOAD_URL` and `NUXT_PUBLIC_SITE_URL` for the environment.

On Payload, configure `RESEND_API_KEY`, `EMAIL_FROM`, `SITE_URL`, `CMS_URL`, and `STAFF_NOTIFICATION_EMAILS` (comma-separated), or staff recipients in Site Settings. Without a Resend key, emails are logged locally rather than delivered. Record-level Email Log entries show delivery failures. Resend the invitation from the Student action after resolving a transport failure.

Students use `/login`, `/set-password` and `/portal`. Their session cookie is HttpOnly, site-scoped and Secure in production. Suspension or expiry is checked on each protected request. Public application references require the matching booking email for lookup and M-Pesa submission. A submitted code never confirms payment automatically.

Run `pnpm typecheck`, `pnpm build`, `pnpm check:server`, and `pnpm build:cms`. The server suite starts its own production Nuxt process against mocked dependencies. Run `pnpm --dir apps-cms check:email-forms` with `TEST_DATABASE_URL` pointing to an empty disposable database whose name includes `acceptance`; it creates test data and must never target a live database. Verify real email delivery and browser flows separately on staging.
