#!/bin/bash
set -e

PREV_TAG=${1:?Usage: ./rollback.sh <previous_image_tag>}
APP_DIR=/opt/cheaptop

echo "=== Rolling back to: $PREV_TAG ==="
cd $APP_DIR

IMAGE_TAG=$PREV_TAG docker compose up -d api frontend

echo "=== Rollback to $PREV_TAG complete ==="
