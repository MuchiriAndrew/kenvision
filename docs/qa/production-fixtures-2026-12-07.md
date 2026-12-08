# Authorised production acceptance fixtures — 7 December 2026

User explicitly requested dummy data on production and a complete Markdown handoff with credentials.

Batch `KV-QA-20261207` added 36 labelled records: 9 users (5 students, 4 staff roles), 5 student profiles, 2 courses, 3 intakes (2 published test intakes and 1 unpublished completed intake), 2 enrollments, 2 synthetic Cash payments, 5 private PDF files, 2 resources, 3 certificates, 2 applications and 1 course-targeted announcement. No existing account passwords were reset. No email sent during seeding. Test financial entries must be excluded from real revenue and removed before launch.

Before/after counts: users 3→12, students 2→7, enrollments 3→5, courses 53→55, intakes 20→23, certificates 0→3. All three production containers remain healthy. Backup commands completed before and after the operation.

25 live checks passed: CMS account authentication/admin boundary, own PDF bytes, cross-student denial, suspended/expired/unentitled denial, revoked-certificate download denial, resource isolation and public valid/revoked certificate verification. Public test intake renders its QA label and application link. Local TypeScript and verification-script syntax checks pass.

No successful browser customer journey is claimed: real Turnstile keys are still missing, so website login and protected submissions remain blocked. Resend delivery is also unavailable. The handoff clearly distinguishes fixtures/checks from blocked manual acceptance steps.

Credential-bearing handoff (mode 600, outside repository): `/Users/muchiriandrew/.local/share/kenvision-handoff/Kenvision-Production-Acceptance-Guide.md`. It contains all 9 unique generated credentials, public/portal/staff test sections, expected results, integration prerequisites, launch gates and cleanup instructions.

Exact-ID private manifest: `/opt/kenvision-v4/shared/qa/manifest.json`; verification result `/opt/kenvision-v4/shared/qa/checks.json`. Restricted local copies are alongside the handoff. Never commit these or generated credentials. Existing root administrator account is unchanged; a dedicated QA super-admin supports testing.

Seed source: `apps-cms/src/seed-production-qa.ts` (explicit acknowledgement gate, idempotent batch manifest, no existing-record overwrite). Verification: `scripts/verify-production-qa.mjs`. Handoff formatter: `scripts/build-qa-handoff.py`.

Cleanup requires a backup and exact manifest IDs, plus any manually created test records, in dependency order described in the guide. Do not reset or replace the production database.
