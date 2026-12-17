#!/bin/sh
set -eu
umask 077
exec 9>/run/lock/kenvision-backup.lock
flock -n 9 || exit 0
cd /var/www/kenvision
mkdir -p /var/backups/kenvision
STAMP=$(date -u +%Y%m%d-%H%M%S)
PREFIX=/var/backups/kenvision/$STAMP
docker compose --env-file release.env -f deploy/client-compose.yml exec -T postgres pg_dump -U kenvision -d kenvision -Fc > "$PREFIX.database.dump"
tar -czf "$PREFIX.uploads.tar.gz" -C shared media private-files
tar -czf "$PREFIX.config.tar.gz" release.env shared/*.env deploy/client-compose.yml /etc/nginx/sites-available /etc/letsencrypt
# The site in /var/www/kenvision-staging is the one going live: its own database, settings and uploads.
docker compose --env-file release.env -f deploy/client-compose.yml exec -T postgres pg_dump -U kenvision -d kenvision_staging -Fc > "$PREFIX.site.database.dump"
tar -czf "$PREFIX.site.config.tar.gz" -C /var/www/kenvision-staging release.env shared/cms.env shared/site.env shared/tumizi.env deploy/staging-compose.yml
# Uploads are large and rarely change, so one copy is kept up to date. Deleted files stay in the copy.
mkdir -p /var/backups/kenvision/site-uploads
rsync -a /var/www/kenvision-staging/shared/media /var/www/kenvision-staging/shared/private-files /var/backups/kenvision/site-uploads/
find /var/backups/kenvision -maxdepth 1 -type f -mtime +14 -name '*.dump' -delete
find /var/backups/kenvision -maxdepth 1 -type f -mtime +14 -name '*.tar.gz' -delete
printf '%s\n' "$PREFIX"
