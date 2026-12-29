# Kenvision client deployment

Host: `ssh root@77.216.226.65`; project `/var/www/kenvision`.

## Live release — 29 December 2026

The client-approved staging website and redesigned CMS are now live at `https://kenvisiontechniks.com` and `https://cms.kenvisiontechniks.com/admin`. Both images use tag `20261229-live`: `kenvision-stage-site:20261229-live` and `kenvision-stage-cms:20261229-live`. The active Compose project is still `/var/www/kenvision-staging`, using `docker compose --env-file release.env -f deploy/staging-compose.yml ...`. Nginx sends the live website to loopback 3012 and live CMS to 3013. The old staging hostnames redirect to the live ones, preserving paths and queries. `www` redirects to the apex.

The existing `kenvision_staging` database and upload folders were promoted in place. Database/authentication secrets and staff passwords were preserved. No migrations or data restore ran. Only 1,082 media records had their stored rendition URLs changed from the staging CMS origin to the live origin; row counts did not change. The public content cache was cleared afterwards. SMTP is enabled using the previously verified shared-hosting settings, and public search indexing is enabled.

Backups before launch:

- `/var/backups/kenvision/20261229-071332.site.database.dump`: restored to a temporary database and every table's row count matched (125 tables); the temporary database was removed.
- `/var/backups/kenvision/20261229-072739.site.database.dump`: second database backup taken by `kenvision-go-live switch` immediately before promotion, also restored and checked against all 125 table counts, with matching `.site.config.tar.gz`, old-stack backup and configuration archives.
- `/var/backups/kenvision/go-live-preflight-20261229/`: dated `site-uploads.tar`, `source.tar.gz`, original UFW rules, original Nginx main configuration and `SHA256SUMS`.
- `/var/backups/kenvision/go-live/`: previous staging `release.env`, `cms.env`, `site.env`, and both Nginx virtual-host configurations, used by the rollback command.
- Restricted off-server database/config copies and before/after DNS inventories: `~/.local/share/kenvision-backups/20261229-go-live/` on Andrew's Mac. Never commit this directory.

DNS was changed through Andrew's existing Chrome cPanel Zone Editor tab. Exactly three records changed: apex A `169.255.59.76` → `77.216.226.65`; apex MX now targets `mail.kenvisiontechniks.com`; `mail` changed from an apex CNAME to an A record pinned to `169.255.59.76`. These three records use TTL 300. A before/after comparison confirmed every other record unchanged, including `www`, SPF, DKIM and DMARC. Both authoritative nameservers confirmed the new website address; recursive resolvers may retain the old website address for the remaining five-minute TTL.

Older mail records had TTL 14,400. To protect mail while those caches expire, temporary socket-activated forwarding sends ports 25, 465, 587, 110, 143, 993 and 995 on the new IPv4 address to the same ports on the existing mail host `169.255.59.76`. It stores no mail and terminates no TLS. An external check verified the forwarded SMTP TLS certificate, and an inbound SMTP envelope accepted the local recipient (250); no message DATA was sent. Units are `kenvision-mail-transition@.socket` / `kenvision-mail-transition@.service`. `kenvision-mail-transition-cleanup.timer` automatically stops forwarding and removes its UFW rules on **30 December 2026, 07:18:04 UTC (10:18:04 Nairobi)**. Manual removal: `/usr/local/sbin/kenvision-mail-transition-cleanup`. The existing mailbox configuration stays on shared hosting.

Verification: both promoted containers healthy; Nginx config valid; 74 direct-to-origin route, image, redirect, indexing and security checks passed. The sitemap API contains 4,194 entries. Anonymous student/payment access is denied, unsigned payment webhooks are denied, missing Turnstile tokens are refused, and foreign-origin payment requests are refused. See `docs/qa/go-live-2026-12-29.json`. Chrome loaded the new live Nuxt homepage with its live canonical URL and all homepage images. Footer navigation between Home and Products landed at the top, with no horizontal overflow. Both authoritative nameservers and resolvers 1.1.1.1/8.8.8.8 subsequently returned the new address. A real customer enquiry, inbox delivery and a live M-Pesa payment were not exercised during this launch.

Rollback: first point the apex A record back to `169.255.59.76` if the former WordPress website must be restored; retain the new independent mail records. This does not remove new bookings from the promoted CMS. To revert the app/config promotion itself, run `/usr/local/sbin/kenvision-go-live rollback`; it restores the previous images/settings/Nginx without restoring the database. Media rendition URLs were rewritten after the switch, so a full return to the former staging configuration also needs those four `media.sizes_*_url` origins changed back from `https://cms.kenvisiontechniks.com/` to `https://staging-cms.kenvisiontechniks.com/`, then the public content cache cleared. Do not restore an old database over new customer activity. The older `/var/www/kenvision` application containers remain available, but no longer serve the public website or main CMS.

## Original deployment — 14–17 December 2026 (historical)

Final origins: `https://kenvisiontechniks.com` and `https://cms.kenvisiontechniks.com`. `www` redirects to the apex. Host Nginx proxies the public site to loopback 3002 and CMS to loopback 3003. PostgreSQL is internal to Docker network `kenvision-client_internal`.

Docker Compose: `docker compose --env-file /var/www/kenvision/release.env -f /var/www/kenvision/deploy/client-compose.yml ...`. Current release images: `kenvision-client-site:20261217-tumizi-complete` and `kenvision-client-cms:20261217-tumizi-verified`. Previous images `kenvision-client-site:20261214-contact-redesign` and `kenvision-client-cms:20261214-brand` remain available for code rollback. Both use the final site/CMS build arguments. Runtime secrets are root-only in `shared/{postgres,cms,site}.env`; `release.env` records image tags. Do not print or commit these files.

Source snapshot `20261214-060810` was taken from mkbuilds immediately before deployment and restored into a verified empty new client database. Uploaded media/private files were restored; source Payload secret preserved for restored data. Known public preview origins were rewritten to final origins. The original mkbuilds environment remains unchanged and available for review.

QA fixture batch `KV-QA-20261207` is removed from this client copy only, by exact-ID ownership-checked manifest. The private manifest and deletion result are in `migration/`; source fixtures remain on mkbuilds. No genuine account passwords were reset. The original administrator email remains `admin@kenvision.mkbuilds.live`; changing host does not change its identity or password.

TLS: Certbot Nginx installer issued a SAN certificate for apex/www/CMS, initially expiring 14 March 2027. Certbot timer is enabled and a no-delay dry-run renewal passed. No registration email was supplied; add an approved contact later if desired. Config is `/etc/nginx/sites-available/kenvision`. Use `nginx -t` before reload. UFW allows SSH and HTTP/HTTPS only; application ports remain loopback.

CMS builds require a larger memory limit than the original preview: the 2.5 GB cgroup failed during native compilation; the successful retry uses `docker build --memory=8g --build-arg SITE_URL=https://kenvisiontechniks.com --build-arg CMS_URL=https://cms.kenvisiontechniks.com -t kenvision-client-cms:<release> -f deploy/Dockerfile.cms .`. Build on Linux. Keep final origin arguments for both apps. The host's legacy Docker builder spends time saving dependency layers; do not mistake that for failed compilation.

Backups: `/usr/local/sbin/kenvision-backup`; root cron at 03:15 server-local time, fourteen-day retention, `/var/backups/kenvision` mode 700. Includes DB, public/private uploads, runtime config, Nginx and Let's Encrypt state. Restore checker `/var/www/kenvision/deploy/check-client-backup.py` restores to a temporary DB and compares counts. Recurring off-server replication still requires a permanent destination; a release snapshot is copied off-server manually.

The shared-hosting SMTP mailer is active in the production CMS, using the dedicated no-reply mailbox. A test message was received successfully; runtime credentials remain only in root-only `shared/cms.env`. The public apex/www are currently restored to the old WordPress host, so that old site's mail remains separate. Staging keeps console-only email. Turnstile is configured for the replacement site's production hostnames; add the staging hostname to its widget before expecting protected forms to work there. Do not report the complete customer flow as passed: form, payment and mail acceptance through the current staging website remain outstanding.

For future releases, back up and inventory the live destination first; do not replay initial restore/cleanup over a populated production DB. Update only changed services and preserve uploads/config/new submissions. A frontend rollback changes the previous image tag; it must not restore an old database over new customer activity.

## Deployment verification

All three containers are healthy. Twenty-two final-origin route/health/CMS login/redirect checks passed using explicit resolution to the client server during DNS propagation; six distinct homepage image URLs returned HTTPS 200 from the final CMS host. Staff login, Secure cookie, student isolation/admin exclusion, anonymous file denial, foreign-origin rejection and fail-closed missing-Turnstile behavior passed with temporary accounts that were removed afterward.

The first backup (`20261214-062619`) restored into a temporary DB and matched users=3, students=2, enrollments=3, pages=29, media=30; restore-check DB was removed. Restricted off-server copy: `~/.local/share/kenvision-backups/20261214-client-live/` on Andrew's Mac. Actual route results: `docs/qa/client-production-routes-2026-12-14.json`.

At verification, both authoritative nameservers and Cloudflare DNS returned the new server, but Google's resolver and the local resolver still cached `169.255.59.76` for some lookups (zone TTL 14,400 seconds). The website may show the former WordPress site through those caches until they expire. Do not change correct records merely to work around cached answers. Incoming email routing is still a separate pending decision.

On 14 December, the hero video control and reduced-motion pause behavior were removed. The site image `kenvision-client-site:20261214-hero-video` was deployed; the existing CMS image, database, and uploads were left in place. Post-deploy browser review confirmed the video autoplays muted and loops, the control is absent, desktop and 390px mobile layouts have no horizontal overflow, and homepage images load. The public marketing routes, schedule, contact, login, certificate check, policies, and `robots.txt` also rendered without broken images. Contact submissions and student sign-in remain unavailable until Turnstile is configured. The homepage discipline cards still have inconsistent CMS image assignments and should be reviewed in the CMS.

The shared contact sections were then refined to match the supplied Make layout: full-width soft-gray background, introductory copy and contact details beside a wider form, with one heading and a stacked mobile layout. The production site image is `kenvision-client-site:20261214-contact-redesign`. Browser review on `/services#site-survey` confirmed the new desktop and 390px mobile layouts render with no horizontal overflow; CMS data was not changed.

## Temporary DNS rollback — 15 December 2026

At the client's request, the public website apex A record was restored through the signed-in cPanel Zone Editor from `77.216.226.65` to the previous WordPress host `169.255.59.76`, keeping TTL 300. The existing `www` CNAME continues to target the apex and therefore follows the rollback. Both authoritative nameservers and public resolvers 1.1.1.1/8.8.8.8 confirmed the restored apex address. A before/after comparison of all 98 zone records confirmed that only the apex A record changed. CMS remains on `77.216.226.65`; MX, TXT and all other records were preserved. Because mail and MX alias the apex in the existing zone, their effective destination also follows the restored root address. The new deployment and its data remain on the client VPS for future work.

Chrome verification after the rollback loaded the old WordPress homepage, titled “Into the future... - Kenvision Techniks”, redirecting normally to `www`. WordPress assets and its course/product navigation were present, and the new Nuxt application root was absent.


## Tumizi collections — 17 December 2026

Kenvision is provisioned in Tumizi production as organisation 82, application 17 and default wallet 113 (KENVISION), with only Payments & Expenses enabled. Collections cost 1%, paid by the organisation; payout tariffs follow Tumizi defaults. Paybill 4044125 is enabled, with payment-specific references supplied by the booking flow. See `docs/TUMIZI_COLLECTIONS.md`.

The client CMS and site images above include STK and Paybill initiation/status, signed webhook reconciliation, automatic admission for exact verified single-receipt payments, and review of exceptional receipts. The same collection component is used by new applicants and returning students. Production secrets are root-only in `shared/tumizi.env`, read only by the CMS service. The backup script now includes every shared/*.env file. The new additive applications.tumizi JSONB migration is recorded; do not replay the initial schema migration against this restored database.

Both apps were built on Linux. The final CMS was rebuilt from the initial Tumizi CMS image with the final source; the final Nuxt image was rebuilt from its cached builder stage with the updated portal pages. Standard deploy/Dockerfile.cms and deploy/Dockerfile.site remain the full-build paths. The previous release image values were preserved at `/var/backups/kenvision/release-before-tumizi.env`.

Production checks: wallet API 200 for wallet 113 at zero balance; unsigned webhook 401; a real signed non-financial handshake from Tumizi 200, including canonical JSON encoding; nonexistent booking 404 before collection; new-origin confirmation page 200; protected initiation 503 while Turnstile remains absent. Local typechecks/builds and 14 server security checks plus 5 Tumizi checks passed. No real STK, deposit, payout or wallet adjustment was performed.

The apex remains on the old WordPress host 169.255.59.76 by the temporary rollback. This release does not change DNS or the legacy WordPress checkout. Turnstile, email delivery and small agreed live-payment acceptance remain prerequisites for reopening the replacement platform to customers.


## Turnstile configured — 17 December 2026

Created the **Kenvision production** Managed widget in Andrew's authenticated Cloudflare account, allowing kenvisiontechniks.com and www.kenvisiontechniks.com. Pre-clearance is off; no DNS/proxy change was made. Site credentials are stored only in root-only shared/site.env using NUXT_PUBLIC_TURNSTILE_SITE_KEY and NUXT_TURNSTILE_SECRET. The prior env is backed up at /var/backups/kenvision/site-before-turnstile.env. Only the site service was recreated; image tags did not change.

Verification: the rebuilt login page includes the public key, does not include the secret, and no longer shows the unavailable-protection message. Cloudflare siteverify returned invalid-input-response (not invalid-input-secret) for an intentionally invalid token. Missing and invalid token requests to collection initiation both return 400 before any collection attempt; no money was moved. A real visitor challenge/complete submission has not been tested against the replacement site because the public apex remains on WordPress during the DNS rollback. A controlled live-payment acceptance test remains pending. Earlier notes about absent Turnstile describe the pre-configuration state.


## Shared-hosting SMTP — 17 December 2026

The dedicated `no-reply@kenvisiontechniks.com` mailbox was created and authenticated TLS SMTP was activated in the production CMS image `kenvision-client-cms:20261217-smtp`. A test email was received at the mailbox. Credentials are held only in root-owned `shared/cms.env`; never copy them into the source tree. Staging uses console-only email. See `docs/EMAIL_SETUP.md` for DNS dependencies before the replacement site returns to the apex.

## Preparing the launch — 17 December 2026 (evening)

See `docs/GO_LIVE.md`. Tumizi is connected to the stack in `/var/www/kenvision-staging`, and the payment notification path on `cms.kenvisiontechniks.com` goes to it (previous Nginx file in `/var/backups/kenvision/nginx/`). The nightly backup previously covered only the older stack; it now also saves the `kenvision_staging` database, its settings, and a current copy of its uploads in `/var/backups/kenvision/site-uploads`. A restore into a temporary database matched the live counts.

## CMS redesign on staging, 23 December 2026

Staging runs `kenvision-stage-cms:20261223-redesign` and `kenvision-stage-site:20261223-redesign`. The two go together: the website reads fields that only the new CMS has. Migrations `20261223_061943_site_menu` and `20261223_073551_cms_redesign` have been run on `kenvision_staging`.

Backup taken with staging stopped, just before the migrations: `/var/backups/kenvision/staging/before-cms-redesign-20261223/` (`database.dump`, `source.tar.gz`, `config.tar.gz`, `release.env`). It was restored into a temporary database and every table's row count matched.

To go back: stop both services, recreate `kenvision_staging` from `database.dump`, copy `release.env` back to `/var/www/kenvision-staging/`, then `docker compose --env-file release.env -f deploy/staging-compose.yml up -d --wait`. This loses anything entered since the backup.

The 31 photos recovered on 22 December had database records but no files on the server. They were downloaded again from the old site the same day, checked against their recorded sizes, and their smaller versions made again.

### Review fixes, later on 23 December 2026

Staging now runs `kenvision-stage-cms:20261223-review-fixes`. The website image is still `kenvision-stage-site:20261223-redesign`, because its code did not change. There were no migrations.

Backup taken first: `/var/backups/kenvision/staging/before-review-fixes-20261223/`. `database.dump` was restored into a temporary database and every table's row count matched. `database-at-switch.dump` was taken just before the switch.

To go back, copy `release.env` from that folder to `/var/www/kenvision-staging/` and run `docker compose --env-file release.env -f deploy/staging-compose.yml up -d --wait`. The database does not need to be restored.

### Test records cleared, 23 December 2026

At the owner's request, payment 3 (KES 10,000,000, reference `Payment1000`) was deleted and intake 62 (`PAYTEST`, KES 1) was archived on `kenvision_staging`. The backup from just before is `/var/backups/kenvision/staging/before-test-records-20261223/`. To use the KES 1 class again for a payment test, bring it back from **Intakes → Archived** and set a new last day to apply.

### Scroll fix, 23 December 2026

Staging now runs `kenvision-stage-site:20261223-scroll`. The CMS and database did not change. Links to pages from the old website now open at the top (`app/router.options.ts`). To go back, copy `release.env` from `/var/backups/kenvision/staging/before-scroll-fix-20261223/` to `/var/www/kenvision-staging/` and run `up -d --wait`.
