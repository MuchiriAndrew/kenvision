# mkbuilds deployment verification — 3 December 2026

- Replaced the existing `kenvision.mkbuilds.live` upstream with the new Linux-built Nuxt release.
- Payload CMS is available at `kenvision-cms.mkbuilds.live/admin`, with its own valid TLS certificate.
- Imported all local CMS data and public/private uploads. Destination: 29 content-page records, 18 media records, 17 published intakes, 53 courses, 3 accounts, 2 student profiles, 3 enrollments. Only the published public pages appear on the site; original draft status is preserved.
- Legacy import mapped 40 courses by slug, 3 accounts by email and 3 pending enrollments. Password hashes/salts were preserved. The old data was confirmed unchanged during deployment and its app stopped after switching traffic.
- All new Compose services report healthy. Public site and CMS return HTTPS 200.
- Browser: homepage and all ten primary public/form routes checked at desktop and 375px. No broken images, horizontal overflow or localhost URLs. Mobile navigation works. Site and CMS login browser consoles were clear. See `deployed-routes.json`.
- Live temporary-account tests: staff login and Secure cookie, student ownership filtering, other-student denial, student admin exclusion, anonymous private-file denial, foreign-origin rejection and missing-Turnstile 503 behavior pass. Temporary records were deleted; final counts are unchanged.
- The pre-replacement backup restored successfully into a separate legacy archive database. The post-deployment backup also restored into a temporary database and matched users=3, students=2, enrollments=3, content_pages=29, media=18; the test database was removed.
- Nightly root-only backups installed with fourteen-day retention. Pre- and post-deployment snapshots were copied to Andrew's restricted off-server backup directory. Recurring off-server replication needs a permanent destination.

## Outstanding activation/configuration

The private credential request was declined. No Turnstile test key, fake secret or production verification bypass was installed. Public pages and staff CMS are running; protected public submissions and student login remain unavailable until valid Turnstile keys are configured. Resend is unset, so email previews are logged rather than delivered. Payment instructions still contain TO CONFIRM; dates/fees and draft policies need client approval. Do not treat this mkbuilds release as an approved customer/payment launch.

Operational paths, environment locations and rollback procedure: `deploy/README.md`. No credentials are recorded here.

## Original Make asset update — 3 December 2026

- Imported all 12 supplied assets with an idempotent, production-ID-aware importer. Updated six public page image mappings, course imagery and brand settings; retained existing media for rollback.
- Local Nuxt typecheck/build and CMS TypeScript checks pass. Browser checks passed 66 route/viewport combinations (320–1440 px), including image loading, overflow, browser errors, schedule filter persistence, 404 and admin redirect.
- Hero video playback, pause/resume and reduced-motion poster fallback passed automated browser checks.
- Production import: media increased from 18 to 30; users=3, students=2, enrollments=3 and content_pages=29 remained unchanged. All 53 existing courses received source imagery without replacing their records.
- Live deployment: all three services healthy; public and CMS health endpoints return OK. Verified the public routes at 1440 px and 375 px with original asset URLs, loaded images and no horizontal overflow. Hero video decoded and played from the CMS with pause/resume working.
- Post-update backup restored into a separate temporary database and matched live counts: 3 users, 2 students, 3 enrollments, 29 pages, 30 media. The temporary restore database was removed.
