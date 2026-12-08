#!/bin/sh
set -eu
umask 077
BACKUP_DIR=/opt/kenvision-backups/v4
mkdir -p "$BACKUP_DIR"
STAMP=$(date -u +%Y%m%d-%H%M%S)
cd /opt/kenvision-v4
docker compose -f compose.yml exec -T postgres pg_dump -U kenvision -d kenvision -Fc > "$BACKUP_DIR/$STAMP.database.dump"
docker compose -f compose.yml exec -T postgres pg_dump -U kenvision -d kenvision_legacy_archive -Fc > "$BACKUP_DIR/$STAMP.legacy.dump"
tar -czf "$BACKUP_DIR/$STAMP.uploads.tar.gz" -C /opt/kenvision-v4/shared media private-files
tar -czf "$BACKUP_DIR/$STAMP.config.tar.gz" -C /opt/kenvision-v4 compose.yml shared/cms.env shared/site.env shared/postgres.env
find "$BACKUP_DIR" -type f -mtime +14 -name '*.dump' -delete
find "$BACKUP_DIR" -type f -mtime +14 -name '*.tar.gz' -delete
