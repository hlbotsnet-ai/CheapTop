# TEST PLAN

> Game Top-Up Platform — Chiến lược kiểm thử toàn diện  
> Tools: Jest · Supertest · Playwright · k6 · OWASP ZAP

---

## 1. Tổng quan chiến lược

| Loại test | Tool | Coverage target | Chạy khi nào |
|-----------|------|-----------------|--------------|
| Unit | Jest | > 80% per module | Mỗi commit (CI) |
| Integration | Jest + Supertest | Tất cả API endpoints | Mỗi PR (CI) |
| End-to-End | Playwright | 6 core flows | Mỗi deploy (staging) |
| Performance | k6 | Pass thresholds | Trước mỗi release |
| Security | OWASP ZAP + manual | Tất cả auth/input paths | Mỗi sprint |

---

## 2. Unit Testing

### Công cụ
- **Jest** — test runner
- **@nestjs/testing** — NestJS test module
- **ts-jest** — TypeScript support

### Phạm vi
Mỗi trong 24 modules phải có unit test riêng:
- Service methods (business logic)
- DTO validation
- Utility functions
- Guards & interceptors

### Coverage target
```
Statements:  > 80%
Branches:    > 75%
Functions:   > 80%
Lines:       > 80%
```

### Ví dụ — CouponService
```typescript
describe('CouponService', () => {
  describe('validateCoupon()', () => {
    it('should return discount for valid percent coupon', async () => {
      const result = await couponService.validate('SAVE10', 150000);
      expect(result.discount_amount).toBe(15000);
      expect(result.final_total).toBe(135000);
    });

    it('should throw when coupon is expired', async () => {
      await expect(couponService.validate('EXPIRED', 100000))
        .rejects.toThrow('Coupon đã hết hạn');
    });

    it('should throw when order total below minimum', async () => {
      await expect(couponService.validate('SAVE10', 5000))
        .rejects.toThrow('Đơn hàng chưa đạt giá trị tối thiểu');
    });

    it('should throw when usage limit reached', async () => {
      // coupon with usage_limit=1, usage_count=1
      await expect(couponService.validate('MAXED', 100000))
        .rejects.toThrow('Coupon đã hết lượt sử dụng');
    });
  });
});
```

### Chạy unit tests
```bash
npm run test                  # all unit tests
npm run test:watch            # watch mode
npm run test:cov              # with coverage report
npm run test -- --testPathPattern=coupon  # single module
```

---

## 3. Integration Testing

### Công cụ
- **Jest** — test runner
- **Supertest** — HTTP assertions
- **@prisma/client** — test database operations

### Setup
```typescript
// test/setup.ts
beforeAll(async () => {
  // Start test NestJS app
  app = await createTestApp();
  // Run migrations on test DB
  await prisma.$executeRaw`...`;
  // Seed test data
  await seedTestData(prisma);
});

afterAll(async () => {
  await prisma.$disconnect();
  await app.close();
});

afterEach(async () => {
  // Clean up data created in test
  await cleanTestData(prisma);
});
```

### Test database
- Dùng database riêng `cheaptop_test` (không dùng dev DB)
- Docker Compose `docker-compose.test.yml` — isolated PostgreSQL + Redis
- Transaction rollback sau mỗi test để isolate

### API Integration Tests — coverage checklist

#### Auth Module
- [x] POST /auth/login — valid credentials → tokens returned
- [x] POST /auth/login — invalid password → 401
- [x] POST /auth/login — 5 failures → rate limit 429
- [x] POST /auth/refresh — valid refresh token → new access token
- [x] POST /auth/refresh — expired refresh token → 401
- [x] POST /auth/logout — token invalidated

#### Pages Module
- [x] GET /pages — returns only published pages for public
- [x] GET /admin/pages — requires auth, returns all pages
- [x] POST /admin/pages — creates page, returns 201
- [x] PUT /admin/pages/:id — updates page, creates new version
- [x] DELETE /admin/pages/:id — soft deletes
- [x] POST /admin/pages/:id/publish — changes status to published

#### Games Module
- [x] GET /games — returns active games only
- [x] GET /games/:slug — 404 on invalid slug
- [x] POST /admin/games — requires admin role
- [x] POST /admin/games — editor role → 403

#### Orders Module
- [x] POST /orders — creates order with correct totals
- [x] POST /orders — applies coupon discount
- [x] POST /orders — invalid product_id → 404
- [x] POST /orders — insufficient stock → 422
- [x] GET /orders/:id — owner can read own order
- [x] GET /orders/:id — other user → 403

#### Payment Module
- [x] POST /payments/webhook/momo — valid signature → update order status
- [x] POST /payments/webhook/momo — invalid signature → 400

### Chạy integration tests
```bash
npm run test:integration       # run all integration tests
docker-compose -f docker-compose.test.yml up -d  # start test dependencies
```

---

## 4. End-to-End Testing

### Công cụ
- **Playwright** — browser automation
- **@playwright/test** — test runner

### 6 Core E2E Scenarios (từ Master Spec)

#### Scenario 1: Đăng nhập Admin
```typescript
test('Admin login flow', async ({ page }) => {
  await page.goto('/admin/login');
  await page.fill('[name=email]', 'admin@cheaptop.vn');
  await page.fill('[name=password]', testPassword);
  await page.click('button[type=submit]');

  // 2FA step
  await page.fill('[name=totp]', generateTOTP(testSecret));
  await page.click('button[type=submit]');

  await expect(page).toHaveURL('/admin/dashboard');
  await expect(page.locator('text=Dashboard')).toBeVisible();
});
```

#### Scenario 2: Tạo trang mới
```typescript
test('Create and publish a page', async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto('/admin/pages/new');
  await page.fill('[name=title]', 'Trang test E2E');
  await page.click('button:text("Publish")');
  await expect(page.locator('.toast')).toContainText('Đã publish thành công');

  // Verify page is public
  await page.goto('/trang-test-e2e');
  await expect(page.locator('h1')).toContainText('Trang test E2E');
});
```

#### Scenario 3: Upload ảnh vào Media Library
```typescript
test('Upload image to media library', async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto('/admin/media');
  const fileInput = page.locator('input[type=file]');
  await fileInput.setInputFiles('./test/fixtures/test-image.jpg');
  await expect(page.locator('.media-grid')).toContainText('test-image.jpg');
});
```

#### Scenario 4: Đăng bài viết blog
```typescript
test('Create and publish blog post', async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto('/admin/posts/new');
  await page.fill('[name=title]', 'Bài viết test');
  await page.fill('[name=content]', 'Nội dung bài viết...');
  await page.click('button:text("Publish")');
  await expect(page.locator('.toast')).toContainText('Đã đăng bài');
});
```

#### Scenario 5: Thêm game mới
```typescript
test('Add new game', async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto('/admin/games/new');
  await page.fill('[name=name]', 'Game Test E2E');
  await page.selectOption('[name=category_id]', { label: 'Nhập vai' });
  await page.selectOption('[name=platform]', 'mobile');
  await page.click('button:text("Lưu")');
  await expect(page.locator('.toast')).toContainText('Game đã được tạo');
});
```

#### Scenario 6: Chỉnh sửa menu
```typescript
test('Edit navigation menu', async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto('/admin/menus');
  await page.click('text=Header Menu');
  await page.click('button:text("Thêm mục")');
  await page.fill('[name=label]', 'Menu Item Test');
  await page.fill('[name=url]', '/test');
  await page.click('button:text("Lưu thay đổi")');
  await expect(page.locator('.toast')).toContainText('Menu đã được cập nhật');
});
```

### Chạy E2E tests
```bash
npx playwright test                    # all tests
npx playwright test --headed           # với browser hiển thị
npx playwright test --project=chromium # chỉ Chrome
npx playwright show-report             # HTML report
```

### E2E CI config
```yaml
# Chỉ chạy E2E trên staging sau khi deploy
- name: Run E2E tests
  run: |
    npx playwright install chromium
    BASE_URL=https://staging.cheaptop.vn npx playwright test
```

---

## 5. Performance Testing

### Công cụ: k6

### Thresholds (pass/fail criteria)
```javascript
export const options = {
  thresholds: {
    http_req_duration: ['p95<500', 'p99<1000'],  // 95% < 500ms
    http_req_failed: ['rate<0.01'],               // Error rate < 1%
  },
};
```

### Test 1: Load Test
```javascript
// test/performance/load.js
export const options = {
  stages: [
    { duration: '2m', target: 50 },   // Ramp up to 50 users
    { duration: '5m', target: 50 },   // Hold 50 users
    { duration: '2m', target: 0 },    // Ramp down
  ],
  thresholds: { http_req_duration: ['p95<500'] },
};

export default function () {
  http.get(`${BASE_URL}/api/v1/games`);
  sleep(1);
}
```

### Test 2: Stress Test
```javascript
export const options = {
  stages: [
    { duration: '2m', target: 100 },
    { duration: '5m', target: 200 },
    { duration: '2m', target: 300 },  // Find breaking point
    { duration: '3m', target: 0 },
  ],
};
```

### Test 3: Spike Test
```javascript
export const options = {
  stages: [
    { duration: '10s', target: 10 },
    { duration: '1m', target: 500 },  // Sudden spike
    { duration: '3m', target: 500 },
    { duration: '10s', target: 0 },
  ],
};
```

### Chạy performance tests
```bash
k6 run test/performance/load.js
k6 run test/performance/stress.js -e BASE_URL=https://staging.cheaptop.vn
```

### Performance targets
| Endpoint | p95 target | p99 target |
|----------|------------|------------|
| GET /games | < 200ms | < 500ms |
| GET /pages/:slug | < 300ms | < 600ms |
| POST /orders | < 800ms | < 1500ms |
| POST /auth/login | < 500ms | < 1000ms |
| POST /media/upload | < 2000ms | < 4000ms |

---

## 6. Security Testing

### Kiểm tra xác thực (Authentication)
- [ ] Token missing → 401
- [ ] Token expired → 401
- [ ] Token tampered (invalid signature) → 401
- [ ] Refresh token reuse (after rotation) → 401
- [ ] Login brute force → 429 after 5 attempts
- [ ] 2FA bypass attempt → blocked

### Kiểm tra phân quyền (Authorization)
- [ ] editor không thể xóa game (cần admin)
- [ ] customer không thể xem /admin/*
- [ ] User A không thể xem order của User B
- [ ] Privilege escalation attempt → 403
- [ ] Horizontal access control (IDOR test)

### Kiểm tra giới hạn tần suất (Rate Limiting)
- [ ] Public API > 200 req/min → 429
- [ ] Login > 5 lần/15 phút → 429 + Retry-After header
- [ ] Upload > 30 files/phút → 429

### Kiểm tra đầu vào độc hại (Malicious Input)
- [ ] SQL injection trong search param → sanitized, no error leak
- [ ] XSS trong title field → stripped, CSP blocks
- [ ] Path traversal trong file upload → rejected
- [ ] Oversized payload (> 10MB) → 413
- [ ] Malicious file type (exe disguised as jpg) → rejected
- [ ] SSRF via URL field → blocked

### Tools
```bash
# OWASP ZAP automated scan
docker run -t owasp/zap2docker-stable zap-baseline.py \
  -t https://staging.cheaptop.vn \
  -r zap-report.html

# Dependency vulnerability check (trong CI)
npm audit --audit-level=high
```

---

## 7. CI Integration — Khi nào chạy gì

| Stage | Tests | Trigger |
|-------|-------|---------|
| Pre-commit hook | Lint + type check | git commit |
| PR checks | Unit + Integration | Pull Request open/update |
| Merge to develop | Unit + Integration + E2E (staging) | Merge |
| Pre-release | Performance + Security scan | Tag creation |
| Post-deploy | Smoke test | After every deploy |

### Smoke test (post-deploy)
```bash
#!/bin/bash
BASE=$1  # e.g. https://staging.cheaptop.vn

curl -sf $BASE/health || exit 1
curl -sf $BASE/api/v1/games | grep -q '"success":true' || exit 1
echo "Smoke test PASSED"
```

---

## 8. Test Data Management

| Data type | Strategy |
|-----------|----------|
| User accounts | Factory functions, deterministic UUIDs |
| Game/product data | Seed script (`prisma/seed.ts`) |
| Images | Fixtures in `test/fixtures/` |
| Payment webhooks | Mock payloads từ gateway docs |
| Production data | Không bao giờ dùng trong test |
| PII | Anonymize trước khi dùng trong staging |

---

## 9. Test Reports

```
Jest HTML report:      coverage/index.html
Playwright report:     playwright-report/index.html
k6 report:             test/performance/report.html
ZAP security report:   test/security/zap-report.html
```

Tất cả reports được publish lên CI artifact storage và link vào PR comment.

---

## Tài liệu liên quan

- [DEPLOYMENT.md](./DEPLOYMENT.md) — CI/CD pipeline integration
- [API_SPEC.md](./API_SPEC.md) — Endpoints cần test
- [SECURITY_GUIDELINES.md](./SECURITY_GUIDELINES.md) — Security test scenarios
