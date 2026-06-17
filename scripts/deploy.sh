#!/bin/bash
set -e

IMAGE_TAG=${1:-latest}
APP_DIR=/opt/cheaptop

echo "=== Deploying image tag: $IMAGE_TAG ==="
cd $APP_DIR

# Pull images mới
IMAGE_TAG=$IMAGE_TAG docker compose pull

# Chạy migration TRƯỚC khi deploy app
docker compose run --rm api npx prisma migrate deploy

# Rolling update API (zero-downtime)
IMAGE_TAG=$IMAGE_TAG docker compose up -d --no-deps --scale api=2 api
sleep 15
IMAGE_TAG=$IMAGE_TAG docker compose up -d --no-deps --scale api=1 api

# Deploy frontend
IMAGE_TAG=$IMAGE_TAG docker compose up -d --no-deps frontend

# Smoke test
echo "=== Running smoke test ==="
curl -sf http://localhost:3001/health || (echo "API health check FAILED" && exit 1)
curl -sf http://localhost:3001/api/v1/games | grep -q '"success":true' || (echo "API games check FAILED" && exit 1)

echo "=== Deploy $IMAGE_TAG complete ==="
