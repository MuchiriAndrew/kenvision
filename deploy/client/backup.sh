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
tar -czf "$PREFIX.config.tar.gz" release.env shared/*.env deploy/client-compose.yml /etc/nginx/sites-available/kenvision /etc/letsencrypt
find /var/backups/kenvision -type f -mtime +14 -name '*.dump' -delete
find /var/backups/kenvision -type f -mtime +14 -name '*.tar.gz' -delete
printf '%s\n' "$PREFIX"
