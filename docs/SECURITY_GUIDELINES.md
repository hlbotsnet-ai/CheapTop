# SECURITY GUIDELINES

> Game Top-Up Platform — Chuẩn bảo mật & quản lý rủi ro  
> Phiên bản: 1.0 · Áp dụng từ: Phase 1

---

## 1. Checklist bảo mật bắt buộc

| # | Yêu cầu | Implementation | Phase |
|---|---------|----------------|-------|
| 1 | **HTTPS** | TLS 1.2+ toàn bộ traffic, HSTS header | 1 |
| 2 | **JWT** | Access token 15 phút, signed bằng RS256 hoặc HS512 | 1 |
| 3 | **Refresh Token** | TTL 7 ngày, rotation mỗi lần dùng, lưu trong DB | 1 |
| 4 | **HttpOnly Cookie** | Áp dụng cho refresh token (không để JS đọc được) | 1 |
| 5 | **RBAC** | Phân quyền dựa trên role, check tại middleware | 1 |
| 6 | **2FA** | TOTP (Google Authenticator, Authy) · Bắt buộc với admin | 1 |
| 7 | **CSRF Protection** | Double Submit Cookie hoặc `SameSite=Strict` | 1 |
| 8 | **XSS Protection** | Content Security Policy (CSP) · Sanitize tất cả input | 1 |
| 9 | **SQL Injection Prevention** | Chỉ dùng Prisma parameterized queries, không raw SQL | 1 |
| 10 | **Rate Limit** | Mặc định: 100 req/min/IP · Login: 5 lần/15 phút/IP | 1 |
| 11 | **Password Hash** | Argon2id (preferred) hoặc bcrypt cost=12 | 1 |
| 12 | **Audit Log** | Ghi log toàn bộ thao tác nhạy cảm | 1 |
| 13 | **Secrets Management** | Biến môi trường, không hardcode, rotation định kỳ | 1 |
| 14 | **Encrypted Backups** | AES-256 cho file backup | 1 |

---

## 2. Authentication Chi Tiết

### JWT Strategy
```
Access Token:
  - Algorithm: HS512 (hoặc RS256 nếu dùng public/private key)
  - TTL: 900 giây (15 phút)
  - Payload: { sub: userId, email, roles[], iat, exp }
  - Không lưu sensitive data trong payload

Refresh Token:
  - TTL: 604800 giây (7 ngày)
  - Lưu hash trong DB (không lưu plain text)
  - Rotation: mỗi lần dùng để lấy access token mới, refresh token cũ bị thu hồi
  - Gửi qua HttpOnly Cookie (không expose qua API response body)
```

### Login Flow
```
1. User gửi email + password
2. Server verify password bằng Argon2id
3. Nếu 2FA enabled → yêu cầu TOTP code
4. Tạo access_token + refresh_token
5. Set refresh_token vào HttpOnly Cookie
6. Trả access_token trong response body
7. Client lưu access_token trong memory (không dùng localStorage)
```

### Token Refresh Flow
```
1. Access token hết hạn → 401 response
2. Client gửi POST /auth/refresh (với HttpOnly Cookie)
3. Server verify refresh token (check DB, check expiry)
4. Thu hồi refresh token cũ
5. Tạo cặp token mới
6. Trả về access token mới
```

### Brute Force Protection
- Login: max 5 lần thất bại / IP / 15 phút → lock tạm thời
- 2FA: max 3 lần thất bại → require re-login
- Account lock: 10 lần thất bại liên tiếp → gửi email cảnh báo

---

## 3. RBAC (Role-Based Access Control)

### Roles hierarchy
```
super_admin
    │ (inherits all)
    ▼
admin
    │ (inherits editor+)
    ▼
editor
    │ (inherits viewer+)
    ▼
viewer
    │
    (read-only)

customer (separate track — end-user permissions)
affiliate (extends customer + affiliate permissions)
```

### Permission Matrix

| Resource | Action | viewer | editor | admin | super_admin |
|----------|--------|--------|--------|-------|-------------|
| pages | read | ✅ | ✅ | ✅ | ✅ |
| pages | create/update | ❌ | ✅ | ✅ | ✅ |
| pages | delete | ❌ | ❌ | ✅ | ✅ |
| games | read | ✅ | ✅ | ✅ | ✅ |
| games | create/update/delete | ❌ | ❌ | ✅ | ✅ |
| users | read | ❌ | ❌ | ✅ | ✅ |
| users | create/update | ❌ | ❌ | ✅ | ✅ |
| users | delete | ❌ | ❌ | ❌ | ✅ |
| roles | * | ❌ | ❌ | ❌ | ✅ |
| orders | read/update | ❌ | ❌ | ✅ | ✅ |
| payments | refund | ❌ | ❌ | ❌ | ✅ |
| audit_logs | read | ❌ | ❌ | ❌ | ✅ |
| settings | read/update | ❌ | ❌ | ✅ | ✅ |

### Implementation (NestJS)
```typescript
// Guard check
@UseGuards(JwtAuthGuard, PermissionGuard)
@RequirePermission('games', 'create')
@Post('/admin/games')
createGame(@Body() dto: CreateGameDto) { ... }
```

---

## 4. Input Validation & Sanitization

### Rules
- Validate tất cả input tại Controller layer bằng `class-validator`
- Strip unknown fields (`whitelist: true, forbidNonWhitelisted: true`)
- Sanitize HTML input bằng `DOMPurify` hoặc `sanitize-html`
- Validate file uploads: mimetype whitelist, max size 10MB
- Giới hạn độ dài string tất cả fields

### Ví dụ DTO
```typescript
class CreateGameDto {
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  @Transform(({ value }) => sanitizeHtml(value, { allowedTags: [] }))
  name: string;

  @IsSlug()
  @MaxLength(255)
  slug: string;

  @IsEnum(['mobile', 'pc', 'console', 'all'])
  platform: string;
}
```

---

## 5. Rate Limiting

| Endpoint group | Limit | Window |
|----------------|-------|--------|
| POST /auth/login | 5 req | 15 phút / IP |
| POST /auth/register | 3 req | 1 giờ / IP |
| POST /auth/refresh | 20 req | 15 phút / IP |
| POST /auth/2fa/verify | 3 req | 5 phút / IP |
| POST /media/upload | 30 req | 1 phút / user |
| GET /api/v1/* (public) | 200 req | 1 phút / IP |
| POST/PUT/DELETE /admin/* | 100 req | 1 phút / user |

Rate limit lưu trong Redis với sliding window algorithm.  
Response khi vượt: `429 Too Many Requests` + header `Retry-After`.

---

## 6. Secrets Management

### Nguyên tắc
- Không hardcode secrets trong code
- Không commit `.env` vào git (chỉ commit `.env.example`)
- Sử dụng biến môi trường inject lúc runtime

### Biến môi trường quan trọng
| Variable | Mô tả |
|----------|-------|
| `DATABASE_URL` | Connection string PostgreSQL |
| `REDIS_URL` | Redis connection URL |
| `JWT_SECRET` | JWT signing secret (min 64 chars) |
| `JWT_REFRESH_SECRET` | Refresh token secret (khác JWT_SECRET) |
| `MOMO_API_KEY` | MoMo payment API key |
| `VNPAY_SECRET_KEY` | VNPay secret |
| `STRIPE_SECRET_KEY` | Stripe secret key |
| `S3_ACCESS_KEY` | Object storage access key |
| `S3_SECRET_KEY` | Object storage secret |
| `SMTP_PASSWORD` | Email service password |
| `ENCRYPTION_KEY` | AES key cho backup encryption |

### Rotation policy
| Secret type | Rotation cycle |
|-------------|----------------|
| JWT_SECRET | Mỗi 90 ngày |
| Payment API keys | Mỗi 180 ngày hoặc khi nghi ngờ bị lộ |
| Admin passwords | Mỗi 90 ngày (enforce) |
| Database password | Mỗi 180 ngày |
| Backup encryption key | Mỗi 1 năm |

---

## 7. Audit Log Policy

### Ghi log khi nào
| Event | Log level |
|-------|-----------|
| User login (success/fail) | INFO / WARN |
| User logout | INFO |
| Password change | WARN |
| 2FA enable/disable | WARN |
| Admin create/update/delete bất kỳ entity | INFO |
| Settings change | WARN |
| Role/permission change | WARN |
| Bulk operations | WARN |
| Payment refund | WARN |
| Failed auth attempts | WARN |
| Rate limit hit | WARN |
| Access to audit logs | INFO |

### Audit log record
```json
{
  "id": "uuid",
  "user_id": "uuid",
  "user_email": "admin@cheaptop.vn",
  "action": "games.update",
  "resource": "games",
  "resource_id": "uuid",
  "old_values": { "is_active": false },
  "new_values": { "is_active": true },
  "ip_address": "192.168.1.1",
  "user_agent": "Mozilla/5.0...",
  "created_at": "2024-06-14T10:30:00Z"
}
```

### Retention
- Audit logs: giữ **minimum 1 năm**
- Không cho phép xóa audit log (append-only)
- Chỉ `super_admin` được xem
- Export phải qua audit log chính nó

---

## 8. Security Headers

Tất cả response phải có:
```http
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Referrer-Policy: strict-origin-when-cross-origin
Content-Security-Policy: default-src 'self'; img-src 'self' https://cdn.cheaptop.vn data:; script-src 'self'; style-src 'self' 'unsafe-inline';
Permissions-Policy: camera=(), microphone=(), geolocation=()
```

---

## 9. Incident Response

### Quy trình khi phát hiện breach
```
1. Phát hiện (monitoring alert / user report)
        │
2. Cô lập (isolate affected service/account)
        │
3. Đánh giá phạm vi (what data, how many users)
        │
4. Thu hồi toàn bộ JWT tokens (rotate JWT_SECRET)
        │
5. Thông báo users bị ảnh hưởng (trong 72h nếu có PII)
        │
6. Patch lỗ hổng
        │
7. Post-mortem & cập nhật tài liệu này
```

### Contacts
- Security Lead: ghi vào `.env.local` (không publish)
- Escalation: Team chat → Email → Call

---

## 10. OWASP Top 10 Mapping

| OWASP | Biện pháp |
|-------|-----------|
| A01 Broken Access Control | RBAC + permission check tại middleware |
| A02 Cryptographic Failures | HTTPS, AES-256 backup, Argon2 password |
| A03 Injection | Prisma ORM, class-validator, sanitize-html |
| A04 Insecure Design | Threat modeling, security review per phase |
| A05 Security Misconfiguration | Security headers, env vars, Docker hardening |
| A06 Vulnerable Components | `npm audit` trong CI pipeline |
| A07 Auth Failures | Brute force protection, 2FA, secure JWT |
| A08 Data Integrity | Signed JWT, webhook signature verification |
| A09 Logging Failures | Audit log, centralized logging, alerting |
| A10 SSRF | Whitelist URL schemas, no user-controlled URLs in server fetch |

---

## Tài liệu liên quan

- [SYSTEM_ARCHITECTURE.md](./SYSTEM_ARCHITECTURE.md) — Kiến trúc hệ thống
- [API_SPEC.md](./API_SPEC.md) — Auth endpoints
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) — audit_logs table
- [DEPLOYMENT.md](./DEPLOYMENT.md) — Secrets trong CI/CD
