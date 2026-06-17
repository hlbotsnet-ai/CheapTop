#!/bin/bash
set -e

BASE=${1:-http://localhost:3001}

echo "=== Smoke test: $BASE ==="
curl -sf $BASE/health              || (echo "FAIL: /health"          && exit 1)
curl -sf $BASE/api/v1/games        | grep -q '"success":true' || (echo "FAIL: /api/v1/games"    && exit 1)
curl -sf $BASE/api/v1/settings     | grep -q '"success":true' || (echo "FAIL: /api/v1/settings"  && exit 1)
echo "=== Smoke test PASSED ==="
