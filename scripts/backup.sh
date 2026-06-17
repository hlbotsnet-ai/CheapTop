#!/bin/bash
set -e

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="/backups/cheaptop_${DATE}.sql.gz"

echo "=== Backup started: $DATE ==="

pg_dump $DATABASE_URL \
  | gzip \
  | openssl enc -aes-256-cbc -pbkdf2 -pass env:ENCRYPTION_KEY \
  > "${BACKUP_FILE}.enc"

# Upload lên S3
aws s3 cp "${BACKUP_FILE}.enc" s3://cheaptop-backups/db/

# Xóa local backup
rm "${BACKUP_FILE}.enc"

echo "=== Backup complete: cheaptop_${DATE}.sql.gz.enc ==="
