# DEPLOY COMMANDS

> Game Top-Up Platform — Tổng hợp lệnh triển khai đầy đủ  
> Tham chiếu: SYSTEM_ARCHITECTURE · DEPLOYMENT · DATABASE_SCHEMA · TEST_PLAN · SECURITY_GUIDELINES

---

## 0. Yêu cầu môi trường

```bash
# Kiểm tra phiên bản tối thiểu
node --version      # >= 20.x
npm --version       # >= 10.x
docker --version    # >= 24.x
docker compose version  # >= 2.x
git --version
```

---

## 1. Cấu trúc thư mục dự án

```bash
mkdir cheaptop && cd cheaptop

# Khởi tạo 2 repo con (hoặc monorepo tuỳ ý)
mkdir -p apps/api apps/web
mkdir -p docs scripts infra/k8s infra/nginx
mkdir -p test/fixtures test/performance test/security
mkdir -p .github/workflows
```

---

## 2. Biến môi trường

```bash
# Tạo file .env.example (commit lên git)
cat > .env.example << 'EOF'
# === DATABASE ===
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/cheaptop

# === REDIS ===
REDIS_URL=redis://:PASSWORD@localhost:6379

# === AUTH ===
JWT_SECRET=CHANGE_ME_MIN_64_CHARS
JWT_REFRESH_SECRET=CHANGE_ME_DIFFERENT_FROM_JWT_SECRET
JWT_ACCESS_TTL=900
JWT_REFRESH_TTL=604800

# === OBJECT STORAGE (MinIO / S3) ===
S3_ENDPOINT=http://localhost:9000
S3_BUCKET=cheaptop-media
S3_ACCESS_KEY=CHANGE_ME
S3_SECRET_KEY=CHANGE_ME
S3_REGION=ap-southeast-1

# === PAYMENT GATEWAYS ===
MOMO_API_KEY=CHANGE_ME
MOMO_SECRET_KEY=CHANGE_ME
VNPAY_TMN_CODE=CHANGE_ME
VNPAY_SECRET_KEY=CHANGE_ME
STRIPE_SECRET_KEY=CHANGE_ME
STRIPE_WEBHOOK_SECRET=CHANGE_ME

# === EMAIL (SMTP) ===
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=CHANGE_ME
SMTP_PASSWORD=CHANGE_ME
SMTP_FROM_NAME=CheapTop
SMTP_FROM_EMAIL=no-reply@cheaptop.vn

# === BACKUP ENCRYPTION ===
ENCRYPTION_KEY=CHANGE_ME_AES256_KEY

# === APP ===
NODE_ENV=development
API_PORT=3001
WEB_PORT=3000
API_BASE_URL=http://localhost:3001
WEB_BASE_URL=http://localhost:3000
EOF

# Copy sang .env cục bộ và điền giá trị thực
cp .env.example .env
# → Mở .env và thay tất cả giá trị CHANGE_ME
```

> **Tham chiếu:** `docs/SECURITY_GUIDELINES.md` — Mục 6 (Secrets Management)

---

## 3. Docker Compose — Local Development

```bash
# Tạo docker-compose.yml
cat > docker-compose.yml << 'EOF'
services:
  postgres:
    image: postgres:16-alpine
    container_name: cheaptop_postgres
    restart: unless-stopped
    ports:
      - "5432:5432"
    environment:
      POSTGRES_DB: cheaptop
      POSTGRES_USER: ${DB_USER:-cheaptop}
      POSTGRES_PASSWORD: ${DB_PASSWORD:-cheaptop_secret}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${DB_USER:-cheaptop}"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    container_name: cheaptop_redis
    restart: unless-stopped
    ports:
      - "6379:6379"
    command: redis-server --requirepass ${REDIS_PASSWORD:-redis_secret}
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

  minio:
    image: minio/minio:latest
    container_name: cheaptop_minio
    restart: unless-stopped
    ports:
      - "9000:9000"
      - "9001:9001"
    environment:
      MINIO_ROOT_USER: ${S3_ACCESS_KEY:-minioadmin}
      MINIO_ROOT_PASSWORD: ${S3_SECRET_KEY:-minioadmin_secret}
    volumes:
      - minio_data:/data
    command: server /data --console-address ":9001"
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:9000/minio/health/live"]
      interval: 30s
      timeout: 10s
      retries: 3

volumes:
  postgres_data:
  redis_data:
  minio_data:
EOF

# Khởi động toàn bộ services hạ tầng
docker compose up -d

# Kiểm tra tất cả containers đang chạy
docker compose ps

# Xem logs (nếu cần debug)
docker compose logs -f postgres
docker compose logs -f redis
```

> **Tham chiếu:** `docs/DEPLOYMENT.md` — Mục 3 (Docker)

---

## 4. Backend (NestJS API)

```bash
cd apps/api

# Khởi tạo project NestJS
npx @nestjs/cli new . --package-manager npm --skip-git

# Cài dependencies theo SYSTEM_ARCHITECTURE.md
npm install \
  @nestjs/config @nestjs/jwt @nestjs/passport \
  @nestjs/throttler @nestjs/bull \
  passport passport-jwt passport-local \
  @prisma/client prisma \
  argon2 \
  class-validator class-transformer \
  sanitize-html \
  ioredis \
  multer @aws-sdk/client-s3 \
  nodemailer

npm install --save-dev \
  @types/passport-jwt @types/passport-local \
  @types/sanitize-html @types/multer @types/nodemailer \
  @nestjs/testing supertest \
  ts-jest jest @types/jest

# Khởi tạo Prisma
npx prisma init --datasource-provider postgresql

# → Paste toàn bộ schema từ docs/DATABASE_SCHEMA.md vào prisma/schema.prisma
```

### 4a. Prisma Migration

```bash
cd apps/api

# Development: tạo migration mới từ schema
npx prisma migrate dev --name init

# Production / Staging: chỉ apply migrations đã có (không interactive)
npx prisma migrate deploy

# Kiểm tra trạng thái migration
npx prisma migrate status

# Seed dữ liệu mẫu
npx prisma db seed
# (cần file prisma/seed.ts — tạo roles mặc định: super_admin, admin, editor, viewer, customer)

# Prisma Studio (UI xem DB trực quan)
npx prisma studio
```

> **Tham chiếu:** `docs/DATABASE_SCHEMA.md` — Mục 11 (Migration Strategy)

### 4b. Chạy API local

```bash
cd apps/api

# Development mode (watch)
npm run start:dev

# Production build
npm run build
npm run start:prod
```

---

## 5. Frontend (Next.js)

```bash
cd apps/web

# Khởi tạo Next.js với TypeScript + Tailwind
npx create-next-app@latest . \
  --typescript \
  --tailwind \
  --app \
  --src-dir \
  --import-alias "@/*"

# Cài thêm dependencies theo DESIGN_SYSTEM.md
npm install \
  @heroicons/react \
  lucide-react \
  clsx \
  tailwind-merge \
  @tanstack/react-query \
  react-hook-form \
  zod \
  @hookform/resolvers

# Chạy dev server
npm run dev

# Build production
npm run build
npm run start
```

> **Tham chiếu:** `docs/DESIGN_SYSTEM.md` — Typography, Color Tokens, Components

---

## 6. Testing

### 6a. Unit Tests

```bash
cd apps/api

# Chạy tất cả unit tests
npm run test

# Watch mode (development)
npm run test:watch

# Coverage report (target: > 80%)
npm run test:cov

# Test một module cụ thể
npm run test -- --testPathPattern=coupon
npm run test -- --testPathPattern=auth
npm run test -- --testPathPattern=games
```

> **Tham chiếu:** `docs/TEST_PLAN.md` — Mục 2 (Unit Testing)

### 6b. Integration Tests

```bash
# Khởi động test database (isolated)
cat > docker-compose.test.yml << 'EOF'
services:
  postgres_test:
    image: postgres:16-alpine
    ports:
      - "5433:5432"
    environment:
      POSTGRES_DB: cheaptop_test
      POSTGRES_USER: cheaptop_test
      POSTGRES_PASSWORD: test_secret
    tmpfs:
      - /var/lib/postgresql/data

  redis_test:
    image: redis:7-alpine
    ports:
      - "6380:6379"
EOF

docker compose -f docker-compose.test.yml up -d

# Chạy integration tests
DATABASE_URL="postgresql://cheaptop_test:test_secret@localhost:5433/cheaptop_test" \
REDIS_URL="redis://localhost:6380" \
npm run test:integration

# Dọn dẹp sau khi test xong
docker compose -f docker-compose.test.yml down -v
```

> **Tham chiếu:** `docs/TEST_PLAN.md` — Mục 3 (Integration Testing)

### 6c. End-to-End Tests (Playwright)

```bash
cd apps/web

# Cài Playwright
npm install --save-dev @playwright/test
npx playwright install chromium

# Chạy tất cả E2E tests
npx playwright test

# Chạy với browser hiển thị (debug)
npx playwright test --headed

# Chạy 1 test cụ thể
npx playwright test tests/auth.spec.ts
npx playwright test tests/games.spec.ts

# Xem HTML report
npx playwright show-report
```

6 core scenarios (từ `docs/TEST_PLAN.md`):
- Login admin + 2FA
- Tạo và publish trang
- Upload ảnh vào Media Library
- Đăng bài viết blog
- Thêm game mới
- Chỉnh sửa menu

### 6d. Performance Tests (k6)

```bash
# Cài k6
# macOS:
brew install k6
# Linux:
sudo apt-get install k6
# Windows:
choco install k6

# Load test
k6 run test/performance/load.js \
  -e BASE_URL=https://staging.cheaptop.vn

# Stress test
k6 run test/performance/stress.js \
  -e BASE_URL=https://staging.cheaptop.vn

# Spike test
k6 run test/performance/spike.js \
  -e BASE_URL=https://staging.cheaptop.vn
```

> **Tham chiếu:** `docs/TEST_PLAN.md` — Mục 5 (Performance Testing)

### 6e. Security Tests (OWASP ZAP)

```bash
# Dependency vulnerability check (chạy trong CI)
npm audit --audit-level=high

# OWASP ZAP automated baseline scan
docker run -t owasp/zap2docker-stable zap-baseline.py \
  -t https://staging.cheaptop.vn \
  -r test/security/zap-report.html

# Xem report
open test/security/zap-report.html
```

> **Tham chiếu:** `docs/TEST_PLAN.md` — Mục 6 (Security Testing)

---

## 7. Build Docker Images

```bash
# Build API image (multi-stage — từ docs/DEPLOYMENT.md)
docker build \
  -t ghcr.io/your-org/cheaptop-api:latest \
  -t ghcr.io/your-org/cheaptop-api:$(git rev-parse --short HEAD) \
  -f apps/api/Dockerfile \
  apps/api/

# Build Frontend image
docker build \
  -t ghcr.io/your-org/cheaptop-web:latest \
  -t ghcr.io/your-org/cheaptop-web:$(git rev-parse --short HEAD) \
  -f apps/web/Dockerfile \
  apps/web/

# Push lên Container Registry
docker push ghcr.io/your-org/cheaptop-api:latest
docker push ghcr.io/your-org/cheaptop-web:latest

# Build multi-arch (amd64 + arm64) — production
docker buildx build \
  --platform linux/amd64,linux/arm64 \
  --push \
  -t ghcr.io/your-org/cheaptop-api:$(git rev-parse --short HEAD) \
  -f apps/api/Dockerfile \
  apps/api/
```

> **Tham chiếu:** `docs/DEPLOYMENT.md` — Mục 3 (Docker)

---

## 8. Tạo Deploy & Rollback Scripts

```bash
# Tạo scripts/deploy.sh
cat > scripts/deploy.sh << 'SCRIPT'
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
SCRIPT

# Tạo scripts/rollback.sh
cat > scripts/rollback.sh << 'SCRIPT'
#!/bin/bash
set -e

PREV_TAG=${1:?Usage: ./rollback.sh <previous_image_tag>}
APP_DIR=/opt/cheaptop

echo "=== Rolling back to: $PREV_TAG ==="
cd $APP_DIR

IMAGE_TAG=$PREV_TAG docker compose up -d api frontend

echo "=== Rollback to $PREV_TAG complete ==="
SCRIPT

# Tạo scripts/smoke-test.sh
cat > scripts/smoke-test.sh << 'SCRIPT'
#!/bin/bash
set -e

BASE=${1:-http://localhost:3001}

echo "=== Smoke test: $BASE ==="
curl -sf $BASE/health              || (echo "FAIL: /health"         && exit 1)
curl -sf $BASE/api/v1/games        | grep -q '"success":true' || (echo "FAIL: /api/v1/games"   && exit 1)
curl -sf $BASE/api/v1/settings     | grep -q '"success":true' || (echo "FAIL: /api/v1/settings" && exit 1)
echo "=== Smoke test PASSED ==="
SCRIPT

# Tạo scripts/backup.sh
cat > scripts/backup.sh << 'SCRIPT'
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
SCRIPT

chmod +x scripts/deploy.sh scripts/rollback.sh scripts/smoke-test.sh scripts/backup.sh
```

> **Tham chiếu:** `docs/DEPLOYMENT.md` — Mục 4, 6, 7

---

## 9. CI/CD Pipeline (GitHub Actions)

```bash
mkdir -p .github/workflows

cat > .github/workflows/deploy.yml << 'EOF'
name: CI/CD Pipeline

on:
  push:
    branches: [develop, main]
  release:
    types: [published]

env:
  REGISTRY: ghcr.io
  API_IMAGE: ghcr.io/${{ github.repository }}/cheaptop-api
  WEB_IMAGE: ghcr.io/${{ github.repository }}/cheaptop-web

jobs:
  # [1] Lint & Type Check
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - run: npm run lint
      - run: npx tsc --noEmit

  # [2] Unit Tests
  unit-test:
    needs: lint
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: cd apps/api && npm ci
      - run: cd apps/api && npm run test:cov
      - uses: actions/upload-artifact@v4
        with:
          name: coverage-report
          path: apps/api/coverage/

  # [3] Integration Tests
  integration-test:
    needs: unit-test
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16-alpine
        env:
          POSTGRES_DB: cheaptop_test
          POSTGRES_USER: cheaptop_test
          POSTGRES_PASSWORD: test_secret
        ports: ['5433:5432']
      redis:
        image: redis:7-alpine
        ports: ['6380:6379']
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: cd apps/api && npm ci
      - run: cd apps/api && npx prisma migrate deploy
        env:
          DATABASE_URL: postgresql://cheaptop_test:test_secret@localhost:5433/cheaptop_test
      - run: cd apps/api && npm run test:integration
        env:
          DATABASE_URL: postgresql://cheaptop_test:test_secret@localhost:5433/cheaptop_test
          REDIS_URL: redis://localhost:6380

  # [4] Build
  build:
    needs: integration-test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20', cache: 'npm' }
      - run: cd apps/api && npm ci && npm run build
      - run: cd apps/web && npm ci && npm run build

  # [5] Docker Build & Push
  docker-push:
    needs: build
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write
    steps:
      - uses: actions/checkout@v4
      - uses: docker/login-action@v3
        with:
          registry: ${{ env.REGISTRY }}
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - uses: docker/build-push-action@v5
        with:
          context: apps/api
          push: true
          tags: ${{ env.API_IMAGE }}:${{ github.sha }},${{ env.API_IMAGE }}:latest
      - uses: docker/build-push-action@v5
        with:
          context: apps/web
          push: true
          tags: ${{ env.WEB_IMAGE }}:${{ github.sha }},${{ env.WEB_IMAGE }}:latest

  # [6] Deploy
  deploy:
    needs: docker-push
    runs-on: ubuntu-latest
    environment: ${{ github.ref == 'refs/heads/main' && 'production' || 'development' }}
    steps:
      - uses: actions/checkout@v4
      - name: Deploy via SSH
        uses: appleboy/ssh-action@v1
        with:
          host: ${{ secrets.DEPLOY_HOST }}
          username: ${{ secrets.DEPLOY_USER }}
          key: ${{ secrets.DEPLOY_SSH_KEY }}
          script: |
            cd /opt/cheaptop
            ./scripts/deploy.sh ${{ github.sha }}

  # [7] Smoke Test
  smoke-test:
    needs: deploy
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Run smoke test
        run: ./scripts/smoke-test.sh ${{ secrets.APP_URL }}

  # [8] E2E Tests (chỉ chạy trên staging)
  e2e-test:
    needs: smoke-test
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20', cache: 'npm' }
      - run: cd apps/web && npm ci
      - run: npx playwright install chromium
      - run: npx playwright test
        env:
          BASE_URL: ${{ secrets.STAGING_URL }}
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: playwright-report
          path: playwright-report/
EOF
```

> **Tham chiếu:** `docs/DEPLOYMENT.md` — Mục 2 (CI/CD Pipeline)

---

## 10. Cron Jobs (Backup hàng ngày)

```bash
# Thêm vào crontab trên production server
crontab -e

# Backup DB lúc 2:00 AM mỗi ngày
0 2 * * * /opt/cheaptop/scripts/backup.sh >> /var/log/cheaptop-backup.log 2>&1

# Kiểm tra crontab đã được thêm
crontab -l
```

> **Tham chiếu:** `docs/DEPLOYMENT.md` — Mục 7 (Backup)

---

## 11. Deploy lên Production

```bash
# Trên production server — deploy lần đầu
ssh deploy@your-server.com

cd /opt/cheaptop
git clone https://github.com/your-org/cheaptop.git .
cp .env.example .env
# → Điền tất cả giá trị production vào .env

# Chạy services hạ tầng
docker compose up -d postgres redis minio

# Chờ postgres sẵn sàng
docker compose exec postgres pg_isready

# Chạy migration
docker compose run --rm api npx prisma migrate deploy

# Seed dữ liệu mặc định (roles, settings)
docker compose run --rm api npx prisma db seed

# Deploy app
./scripts/deploy.sh latest

# Kiểm tra
./scripts/smoke-test.sh https://cheaptop.vn
```

---

## 12. Rollback

```bash
# Rollback về commit trước (thay <sha> bằng image tag cũ)
./scripts/rollback.sh abc1234

# Kiểm tra sau rollback
./scripts/smoke-test.sh https://cheaptop.vn

# Rollback database (nếu cần)
psql $DATABASE_URL < migrations/rollback-<migration_name>.sql
```

> **Tham chiếu:** `docs/DEPLOYMENT.md` — Mục 6 (Rollback)

---

## 13. Health Check & Monitoring

```bash
# Kiểm tra health tất cả services
curl https://cheaptop.vn/health
curl https://cheaptop.vn/health/db
curl https://cheaptop.vn/health/redis

# Xem logs realtime
docker compose logs -f api
docker compose logs -f frontend

# Xem resource usage
docker stats

# Xem Prometheus metrics (admin only)
curl -H "Authorization: Bearer $ADMIN_TOKEN" https://cheaptop.vn/metrics
```

> **Tham chiếu:** `docs/DEPLOYMENT.md` — Mục 8 (Monitoring & Alerting)

---

## 14. Tham chiếu tài liệu

| Lệnh / Mục đích | Tài liệu |
|-----------------|----------|
| Kiến trúc services, modules | `docs/SYSTEM_ARCHITECTURE.md` |
| Schema Prisma, migrations | `docs/DATABASE_SCHEMA.md` |
| REST endpoints, request/response | `docs/API_SPEC.md` |
| Màn hình admin, RBAC | `docs/ADMIN_UI_SPEC.md` |
| Color tokens, components | `docs/DESIGN_SYSTEM.md` |
| JWT, 2FA, secrets, RBAC | `docs/SECURITY_GUIDELINES.md` |
| Docker, CI/CD, backup, rollback | `docs/DEPLOYMENT.md` |
| Jest, Playwright, k6, ZAP | `docs/TEST_PLAN.md` |
| Phase timeline, priorities | `docs/roadmap.md` |
