# Kenvision mkbuilds deployment

Site: https://kenvision.mkbuilds.live
CMS: https://kenvision-cms.mkbuilds.live/admin

Host: root@167.86.112.85. The frontend release is `/opt/kenvision-v4/releases/20261203-original-assets` (image `kenvision-v4-site:20261207-login-image`); the CMS retains image `kenvision-v4-cms:20261203`, managed by `/opt/kenvision-v4/compose.yml`. Compose project `kenvision-v4` runs PostgreSQL 17, the Payload CMS on host loopback port 3003, and Nuxt on loopback port 3002. Host nginx listens on the existing 8099 internal listener and dispatches the two hostnames. Nginx Proxy Manager owns public TLS and forwards both to 8099.

Persistent uploads are in `/opt/kenvision-v4/shared/media` and `private-files`. Root-only `cms.env`, `site.env` and `postgres.env` live beside them. Do not print or commit these files. All images are built on Linux; never upload the Mac `.output` or native dependencies.

The source local database and uploads are copied in full. Localhost origins are rewritten to public HTTPS origins after restore. The original server database was inspected and backed up before migration, and separately restored as `kenvision_legacy_archive` to verify the backup. The legacy importer maps courses by slug and accounts by email, copies password hashes/salts, creates student profiles, and maps each historical enrollment into an unpublished imported intake. Pending legacy enrollments remain pending-payment; no payment is confirmed by migration. Undated imported bookings require staff timetable review. Original data remains in the old stack and backup archive.

The copied database already contains its full schema. Do not run the initial CREATE TABLE migration over it. Future schema changes need an incremental migration tested against a restored copy. Do not replace live databases with later local dumps.

## Runtime integration configuration

Set `NUXT_TURNSTILE_SECRET` and `NUXT_PUBLIC_TURNSTILE_SITE_KEY` in `shared/site.env` for this hostname. With no Turnstile secret, public pages and CMS start, but protected form/sign-in submissions reject with 503. No placeholder key or production bot-check bypass is used. Set `RESEND_API_KEY`, `EMAIL_FROM` and staff recipients in `shared/cms.env` / Site Settings for delivered email. Without it, previews are logged rather than delivered. Recreate only the affected service after changing env files.

Confirm the payment number, dates/fees and policy wording in CMS before customer launch. Draft policy text and TO CONFIRM payment details have intentionally not been invented.

## Backup and rollback

Pre-replacement backups are in `/opt/kenvision-backups/pre-v4`, with off-server pre- and post-deployment copies in Andrew's restricted local application-data backup directory. The old deployment remains `/opt/kenvision`, its original database volume remains intact, and its application image is retained.

The nightly backup script `/opt/kenvision-v4/backup.sh` dumps the new and archived databases plus uploads and runtime configuration into root-only `/opt/kenvision-backups/v4`, retaining fourteen days. Recurring off-server replication still needs a destination; the pre-replacement backup was copied off-server during this release.

To roll back the web switch, start `kenvision-app-1`, restore `/opt/kenvision-backups/pre-v4/nginx.conf` to `/etc/nginx/sites-available/kenvision`, run `nginx -t`, and reload nginx. Preserve the new database and any new submissions when rolling back; do not restore an old dump over them. The separate CMS host may remain configured while investigating.

## Operations

`docker compose -f /opt/kenvision-v4/compose.yml ps`

`docker compose -f /opt/kenvision-v4/compose.yml logs --tail=100 site cms`

Health endpoints: site `/api/health`; CMS `/api/health` (includes a DB read). Live acceptance checks use temporary records and delete them after checking authentication/data access. They never send email or confirm a real payment.

## Original Make assets

`apps-cms/src/import-make-assets.ts` imports the 12 supplied files idempotently by Media source URL and updates only public imagery and brand settings. It preserves accounts, admissions, and page publication status. The source README describes service photos as generated scenes. The hero video supports pause/play and uses its poster for reduced-motion preferences.

The pre-update content snapshot is `/opt/kenvision-v4/shared/before-original-assets.json`; the compose rollback copy is `shared/compose-before-original-assets.yml`. Switching the site image back restores the earlier frontend without reverting the database.
