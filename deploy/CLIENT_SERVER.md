# Kenvision client server — files staged 8 December 2026

SSH: `ssh root@77.216.226.65`. Project: `/var/www/kenvision`.

Ubuntu 24.04, six cores, approximately 12 GB RAM and 193 GB disk. Docker, Compose v2, Nginx and Certbot are installed. Nginx is stopped and disabled; no site vhost, domain, DNS change or application containers have been configured. Current user scope is staging only; final domain and activation follow later.

The current source is copied without Git history, dependencies/build outputs, local credentials/env files or local uploads. Safe `.env.example` files are provided as examples. Install/build on Linux later; do not copy the Mac `.output`.

## Restricted migration snapshot

`migration/` is root-only and contains the 8 December preview database dump, uploads archive, legacy archive dump and runtime-config backup plus the exact QA fixture manifest. Config backup and QA manifest contain secrets: never put them under a publicly served document root, source control or client downloads. Nginx must proxy to the application rather than serving the project directory. Snapshot is staged, not imported. Before final cutover, take a fresh preview snapshot again if content or submissions changed.

Source backup prefix: `20261208-172052`, taken on preview `167.86.112.85`. Off-server copy: Andrew's restricted local backup directory `~/.local/share/kenvision-backups/20261208-client-staging`. Compare SHA-256 checksums before restore.

Preview remains running independently under `/opt/kenvision-v4` on the mkbuilds server. Existing content and genuine accounts must be preserved; do not seed this destination from the local development DB. The snapshot includes QA batch `KV-QA-20261207` and synthetic payment records: remove test records from the restored destination by exact manifest IDs before public launch. Keep the preview fixtures available for review unless separately asked to remove them there.

## Later deployment

Use `kenvision-client-deploy` at `/Users/muchiriandrew/.codex-t3/account-b/skills/kenvision-client-deploy/SKILL.md`.

- Obtain final website and CMS origins.
- `deploy/client-compose.yml` targets this host/project path and requires `KENVISION_SITE_IMAGE` and `KENVISION_CMS_IMAGE` release tags.
- Create root-only `shared/postgres.env`, `shared/cms.env`, `shared/site.env` using the source names as guidance and the final domains. Do not run the old mkbuilds `prepare-env.py` unchanged.
- Both Dockerfiles accept `SITE_URL` and `CMS_URL` build arguments; pass the final origins. Current defaults preserve the existing mkbuilds build behavior.
- Restore only into an empty new DB after inventory, restore uploads to shared bind mounts with UID 1000 ownership, and rewrite old preview origins using a backed-up scoped operation. Do not replay the initial CREATE TABLE migration over a restored schema.
- Configure Nginx, firewall, TLS and DNS when authorised. Keep DB private and application ports loopback-only. Proxy through the application; never serve the project or migration directory as static root.
- Configure real Turnstile and Resend; obtain client-approved payment details, policies and schedule. Retest end-to-end before launch.
- Install target-aware backups and off-server replication; restore-test them. Existing `deploy/backup.sh` assumes mkbuilds paths and a legacy archive DB and needs adapting.

No new runtime secrets or customer-facing DNS configuration have been created on this host during staging.
