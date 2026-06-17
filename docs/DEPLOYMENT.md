# DEPLOYMENT

> Game Top-Up Platform — Quy trình triển khai & vận hành  
> Stack: Docker · GitHub Actions / GitLab CI · Kubernetes-ready

---

## 1. Môi trường triển khai

| Môi trường | Branch | URL | Database | Mục đích |
|------------|--------|-----|----------|----------|
| `local` | any | `localhost:3000` | Docker Compose local | Phát triển cá nhân |
| `development` | `develop` | `dev.cheaptop.vn` | Dev DB (shared) | Integration testing |
| `staging` | `main` (pre-release) | `staging.cheaptop.vn` | Clone prod (anonymized) | QA, UAT |
| `production` | `main` (tagged) | `cheaptop.vn` | Production PostgreSQL cluster | Live traffic |

### Environment Variables per env
```
.env.local          → local development
.env.development    → development server
.env.staging        → staging server
.env.production     → production (injected by CI/CD, không commit)
```

---

## 2. CI/CD Pipeline

### Tổng quan
```
Commit / PR
    │
    ▼
[1] Lint & Format Check
    (ESLint, Prettier, TypeScript tsc --noEmit)
    │
    ▼
[2] Unit Tests
    (Jest, coverage > 80%)
    │
    ▼
[3] Integration Tests
    (Jest + test DB in Docker)
    │
    ▼
[4] Build
    (next build + nestjs build)
    │
    ▼
[5] Docker Image Build
    (docker buildx, multi-arch: amd64/arm64)
    │
    ▼
[6] Push to Container Registry
    (GitHub Container Registry / Docker Hub)
    │
    ▼
[7] Deploy to target environment
    (docker compose pull && up -d)
    │
    ▼
[8] Smoke Test
    (curl health endpoints, basic API check)
```

### GitHub Actions config
```yaml
# .github/workflows/deploy.yml (tóm tắt)
on:
  push:
    branches: [develop, main]
  release:
    types: [published]

jobs:
  lint-test:
    runs-on: ubuntu-latest
    steps:
      - npm ci
      - npm run lint
      - npm run test:ci

  build-push:
    needs: lint-test
    steps:
      - docker buildx build --push \
          -t ghcr.io/org/cheaptop-api:${{ github.sha }} \
          -t ghcr.io/org/cheaptop-api:latest .

  deploy:
    needs: build-push
    environment: ${{ github.ref == 'refs/heads/main' && 'production' || 'development' }}
    steps:
      - ssh deploy@server "cd /app && ./scripts/deploy.sh ${{ github.sha }}"
```

---

## 3. Docker

### Service composition
```yaml
# docker-compose.yml (tóm tắt)
services:
  api:
    image: ghcr.io/org/cheaptop-api:latest
    ports: ["3001:3001"]
    env_file: .env
    depends_on: [postgres, redis]
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3001/health"]
      interval: 30s
      timeout: 10s
      retries: 3

  frontend:
    image: ghcr.io/org/cheaptop-web:latest
    ports: ["3000:3000"]
    env_file: .env
    depends_on: [api]

  postgres:
    image: postgres:16-alpine
    volumes:
      - postgres_data:/var/lib/postgresql/data
    environment:
      POSTGRES_DB: cheaptop
      POSTGRES_USER: ${DB_USER}
      POSTGRES_PASSWORD: ${DB_PASSWORD}

  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data
    command: redis-server --requirepass ${REDIS_PASSWORD}

  minio:
    image: minio/minio:latest
    volumes:
      - minio_data:/data
    command: server /data --console-address ":9001"

volumes:
  postgres_data:
  redis_data:
  minio_data:
```

### Dockerfile (API — NestJS)
```dockerfile
# Multi-stage build
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production && npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json .
COPY --from=builder /app/prisma ./prisma
USER appuser
EXPOSE 3001
CMD ["node", "dist/main.js"]
```

### Dockerfile (Frontend — Next.js)
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
USER appuser
EXPOSE 3000
ENV NODE_ENV=production
CMD ["node", "server.js"]
```

---

## 4. Deploy Script

```bash
#!/bin/bash
# scripts/deploy.sh
set -e

IMAGE_TAG=${1:-latest}
APP_DIR=/opt/cheaptop

echo "=== Deploying image tag: $IMAGE_TAG ==="

cd $APP_DIR

# Pull new images
docker compose pull

# Run database migrations (zero-downtime)
docker compose run --rm api npx prisma migrate deploy

# Rolling update (replace containers one at a time)
docker compose up -d --no-deps --scale api=2 api
sleep 10
docker compose up -d --no-deps --scale api=1 api

docker compose up -d --no-deps frontend

echo "=== Smoke test ==="
curl -f http://localhost:3001/health || (echo "Health check FAILED" && exit 1)

echo "=== Deploy complete ==="
```

---

## 5. Database Migration trong CI/CD

```
Khi nào chạy migration:
  - Luôn chạy TRƯỚC khi deploy app mới
  - Dùng: npx prisma migrate deploy (production-safe, không interactive)
  - KHÔNG dùng: npx prisma migrate dev (chỉ dùng local)

Zero-downtime migration rules:
  - Không bao giờ DROP COLUMN trong migration đầu tiên
  - Quy trình: (1) Add column nullable → (2) Deploy code đọc cả 2 → (3) Backfill → (4) Add NOT NULL → (5) Remove old code → (6) Drop old column
  - Không đổi tên column trực tiếp → add new + migrate data + drop old
```

---

## 6. Rollback

### Single-command rollback
```bash
# Rollback về image tag trước đó
./scripts/rollback.sh <previous_image_tag>

# scripts/rollback.sh
#!/bin/bash
PREV_TAG=$1
cd /opt/cheaptop
IMAGE_TAG=$PREV_TAG docker compose up -d api frontend
echo "Rolled back to $PREV_TAG"
```

### Database rollback
- Prisma không hỗ trợ auto-rollback
- Mỗi migration phải có file `rollback-<migration_name>.sql` đi kèm
- Chạy rollback thủ công: `psql $DATABASE_URL < rollback-<name>.sql`
- Test rollback trên staging TRƯỚC khi áp dụng production

---

## 7. Backup

### Database backup
```bash
# Chạy hàng ngày lúc 2:00 AM (cron)
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="/backups/cheaptop_$DATE.sql.gz"

pg_dump $DATABASE_URL | gzip | \
  openssl enc -aes-256-cbc -pbkdf2 -pass env:ENCRYPTION_KEY \
  > "$BACKUP_FILE.enc"

# Upload lên S3
aws s3 cp "$BACKUP_FILE.enc" s3://cheaptop-backups/db/

# Xóa local backup sau khi upload
rm "$BACKUP_FILE.enc"
```

### Backup schedule
| Loại | Tần suất | Retention | Lưu trữ |
|------|----------|-----------|---------|
| Full DB dump | Hàng ngày 2:00 AM | 30 ngày | S3 encrypted |
| Transaction logs | Liên tục (WAL) | 7 ngày | S3 encrypted |
| Media files | Hàng tuần | 90 ngày | S3 encrypted |
| Config files | Khi thay đổi | 1 năm | Git (không sensitive) |

### Backup verification
- Hàng tuần: restore backup vào môi trường test và verify data integrity
- Alert khi backup job fail (PagerDuty / Slack webhook)

---

## 8. Monitoring & Alerting

### Health check endpoints
```
GET /health              → { status: "ok", db: "ok", redis: "ok" }
GET /health/db           → Database connectivity
GET /health/redis        → Redis connectivity
GET /metrics             → Prometheus metrics (admin-only)
```

### Alert rules (Uptime monitoring)
| Alert | Threshold | Action |
|-------|-----------|--------|
| API response time > 2s | 3 lần liên tiếp | Slack alert |
| Error rate > 5% | 1 phút | PagerDuty |
| DB connections > 80% | Ngay lập tức | PagerDuty |
| Disk usage > 80% | Ngay lập tức | Slack alert |
| Failed backup | Sau 30 phút | Slack alert |
| Memory > 85% | 5 phút | Slack alert |

---

## 9. Kubernetes-Ready (Phase 8)

### Namespace layout
```
cheaptop-production     → production workloads
cheaptop-staging        → staging workloads
cheaptop-monitoring     → Prometheus, Grafana
cheaptop-ingress        → Nginx ingress controller
```

### Resource limits (mỗi pod)
```yaml
resources:
  requests:
    cpu: "100m"
    memory: "256Mi"
  limits:
    cpu: "500m"
    memory: "512Mi"
```

### HPA (Horizontal Pod Autoscaler)
```yaml
minReplicas: 2
maxReplicas: 10
metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
```

---

## 10. Disaster Recovery

| Metric | Target |
|--------|--------|
| RTO (Recovery Time Objective) | < 1 giờ |
| RPO (Recovery Point Objective) | < 24 giờ |

### DR Runbook
```
1. Phát hiện outage (monitoring alert)
2. Assess: database còn sống không? App server còn sống không?
3. Nếu DB down:
   a. Failover sang replica (nếu có hot standby)
   b. Hoặc restore từ backup mới nhất
4. Nếu App server down:
   a. Deploy lên server mới từ image trong registry
   b. Trỏ DNS về IP mới
5. Verify: smoke test + dữ liệu integrity
6. Post-incident report trong 24h
```

---

## Tài liệu liên quan

- [SYSTEM_ARCHITECTURE.md](./SYSTEM_ARCHITECTURE.md) — Kiến trúc hạ tầng
- [SECURITY_GUIDELINES.md](./SECURITY_GUIDELINES.md) — Secrets management trong CI/CD
- [TEST_PLAN.md](./TEST_PLAN.md) — Smoke test sau deploy
