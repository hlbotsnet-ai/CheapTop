# API SPECIFICATION

> Game Top-Up Platform — REST API đặc tả đầy đủ  
> Base URL: `/api/v1` · Auth: `Bearer <JWT>`

---

## 1. Quy ước chung

### Base URL
```
Production:  https://api.cheaptop.vn/api/v1
Staging:     https://api-staging.cheaptop.vn/api/v1
Development: http://localhost:3001/api/v1
```

### Authentication Header
```http
Authorization: Bearer <access_token>
```

### Request Headers
```http
Content-Type: application/json
Accept: application/json
X-Request-ID: <uuid>          # optional, for tracing
Accept-Language: vi            # vi | en
```

### Rate Limit Headers (Response)
```http
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1718358000
```

---

## 2. Response Format

### Success
```json
{
  "success": true,
  "data": { ... },
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8
  }
}
```

### Error
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Email không hợp lệ",
    "details": [
      { "field": "email", "message": "Must be a valid email" }
    ]
  }
}
```

### HTTP Status Codes
| Code | Meaning |
|------|---------|
| 200 | OK |
| 201 | Created |
| 204 | No Content (DELETE success) |
| 400 | Bad Request / Validation Error |
| 401 | Unauthorized (missing/invalid token) |
| 403 | Forbidden (insufficient permission) |
| 404 | Not Found |
| 409 | Conflict (duplicate slug, email exists) |
| 422 | Unprocessable Entity |
| 429 | Too Many Requests |
| 500 | Internal Server Error |

---

## 3. Auth Module

### POST /api/v1/auth/login
```json
// Request
{
  "email": "admin@cheaptop.vn",
  "password": "SecurePass123!"
}

// Response 200
{
  "success": true,
  "data": {
    "access_token": "eyJhbGci...",
    "refresh_token": "eyJhbGci...",
    "expires_in": 900,
    "token_type": "Bearer",
    "user": {
      "id": "uuid",
      "email": "admin@cheaptop.vn",
      "name": "Admin",
      "roles": ["admin"]
    }
  }
}
```

### POST /api/v1/auth/logout
```http
Authorization: Bearer <token>
// Response 204
```

### POST /api/v1/auth/refresh
```json
// Request
{ "refresh_token": "eyJhbGci..." }

// Response 200
{ "success": true, "data": { "access_token": "...", "expires_in": 900 } }
```

### POST /api/v1/auth/register
```json
// Request
{
  "email": "user@example.com",
  "password": "SecurePass123!",
  "name": "Nguyen Van A",
  "phone": "0901234567"
}
// Response 201 — user object
```

### POST /api/v1/auth/2fa/enable
```json
// Response 200
{ "success": true, "data": { "qr_code_url": "...", "secret": "..." } }
```

### POST /api/v1/auth/2fa/verify
```json
// Request
{ "code": "123456" }
// Response 200 — backup codes
```

---

## 4. Users Module

| Method | Endpoint | Permission | Mô tả |
|--------|----------|------------|-------|
| GET | `/users` | `admin` | Danh sách users |
| GET | `/users/:id` | `admin` | Chi tiết user |
| POST | `/users` | `admin` | Tạo user mới |
| PATCH | `/users/:id` | `admin` | Cập nhật user |
| DELETE | `/users/:id` | `super_admin` | Xóa user (soft) |
| GET | `/users/me` | `authenticated` | Profile của mình |
| PATCH | `/users/me` | `authenticated` | Cập nhật profile |
| POST | `/users/me/change-password` | `authenticated` | Đổi mật khẩu |

### GET /api/v1/users
```
Query params:
  page=1&limit=20
  search=nguyen
  role=admin
  is_active=true
  sort=created_at:desc
```

---

## 5. CMS: Pages Module

| Method | Endpoint | Permission | Mô tả |
|--------|----------|------------|-------|
| GET | `/pages` | `public` | Danh sách trang (published) |
| GET | `/pages/:slug` | `public` | Chi tiết trang theo slug |
| GET | `/admin/pages` | `editor` | Tất cả trang (admin) |
| POST | `/admin/pages` | `editor` | Tạo trang mới |
| PUT | `/admin/pages/:id` | `editor` | Cập nhật trang |
| DELETE | `/admin/pages/:id` | `admin` | Xóa trang |
| POST | `/admin/pages/:id/publish` | `editor` | Publish trang |
| POST | `/admin/pages/:id/unpublish` | `editor` | Unpublish |
| GET | `/admin/pages/:id/versions` | `editor` | Lịch sử phiên bản |
| POST | `/admin/pages/:id/versions/:versionId/restore` | `admin` | Khôi phục phiên bản |

---

## 6. CMS: Menus Module

| Method | Endpoint | Permission | Mô tả |
|--------|----------|------------|-------|
| GET | `/menus` | `public` | Tất cả menus (public) |
| GET | `/menus/:location` | `public` | Menu theo vị trí |
| GET | `/admin/menus` | `editor` | Danh sách menus (admin) |
| POST | `/admin/menus` | `editor` | Tạo menu |
| PUT | `/admin/menus/:id` | `editor` | Cập nhật menu |
| DELETE | `/admin/menus/:id` | `admin` | Xóa menu |
| PUT | `/admin/menus/:id/items` | `editor` | Cập nhật toàn bộ items (reorder) |

---

## 7. Media Module

| Method | Endpoint | Permission | Mô tả |
|--------|----------|------------|-------|
| GET | `/admin/media` | `editor` | Danh sách files |
| POST | `/media/upload` | `editor` | Upload file |
| DELETE | `/admin/media/:id` | `editor` | Xóa file |
| GET | `/admin/media/folders` | `editor` | Danh sách folders |
| POST | `/admin/media/folders` | `editor` | Tạo folder |

### POST /api/v1/media/upload
```http
Content-Type: multipart/form-data

file: <binary>
folder_id: uuid (optional)
alt_text: string (optional)
```

---

## 8. Banners Module

| Method | Endpoint | Permission | Mô tả |
|--------|----------|------------|-------|
| GET | `/banners` | `public` | Banners đang active |
| GET | `/banners/:position` | `public` | Banners theo vị trí |
| GET | `/admin/banners` | `editor` | Tất cả banners |
| POST | `/admin/banners` | `editor` | Tạo banner |
| PUT | `/admin/banners/:id` | `editor` | Cập nhật banner |
| DELETE | `/admin/banners/:id` | `admin` | Xóa banner |

---

## 9. Games Module

| Method | Endpoint | Permission | Mô tả |
|--------|----------|------------|-------|
| GET | `/games` | `public` | Danh sách game (active) |
| GET | `/games/:slug` | `public` | Chi tiết game |
| GET | `/games/:slug/packages` | `public` | Gói nạp của game |
| GET | `/game-categories` | `public` | Danh mục game |
| POST | `/admin/games` | `admin` | Tạo game |
| PUT | `/admin/games/:id` | `admin` | Cập nhật game |
| DELETE | `/admin/games/:id` | `admin` | Xóa game |
| POST | `/admin/games/:id/packages` | `admin` | Thêm gói nạp |
| PUT | `/admin/games/:id/packages/:pkgId` | `admin` | Cập nhật gói |
| DELETE | `/admin/games/:id/packages/:pkgId` | `admin` | Xóa gói |

### GET /api/v1/games
```
Query params:
  page=1&limit=20
  category=nhap-vai
  platform=mobile
  featured=true
  search=liên quân
  sort=name:asc
```

### Response: GET /api/v1/games/:slug
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "Liên Quân Mobile",
    "slug": "lien-quan-mobile",
    "description": "...",
    "thumbnail_url": "https://cdn.cheaptop.vn/games/lq.jpg",
    "category": { "id": "uuid", "name": "Nhập vai", "slug": "nhap-vai" },
    "platform": "mobile",
    "is_featured": true,
    "packages": [
      {
        "id": "uuid",
        "name": "149 Quân Huy",
        "price": 15000,
        "original_price": null,
        "currency": "VND",
        "sku": "LQ-149QH"
      }
    ]
  }
}
```

---

## 10. Blog Module

| Method | Endpoint | Permission | Mô tả |
|--------|----------|------------|-------|
| GET | `/posts` | `public` | Danh sách bài viết |
| GET | `/posts/:slug` | `public` | Chi tiết bài viết |
| GET | `/posts/categories` | `public` | Danh mục bài viết |
| POST | `/admin/posts` | `editor` | Tạo bài viết |
| PUT | `/admin/posts/:id` | `editor` | Cập nhật bài viết |
| DELETE | `/admin/posts/:id` | `admin` | Xóa bài viết |
| POST | `/admin/posts/:id/publish` | `editor` | Publish bài viết |

---

## 11. Orders Module

| Method | Endpoint | Permission | Mô tả |
|--------|----------|------------|-------|
| POST | `/orders` | `customer` | Tạo đơn hàng |
| GET | `/orders/:id` | `customer` | Chi tiết đơn (owner only) |
| GET | `/orders/me` | `customer` | Đơn hàng của tôi |
| POST | `/orders/:id/cancel` | `customer` | Hủy đơn |
| GET | `/admin/orders` | `admin` | Tất cả đơn hàng |
| PATCH | `/admin/orders/:id/status` | `admin` | Cập nhật trạng thái |

### POST /api/v1/orders
```json
// Request
{
  "items": [
    { "product_id": "uuid", "quantity": 1, "game_account": "12345678" }
  ],
  "coupon_code": "SAVE10",
  "payment_method": "momo"
}

// Response 201
{
  "success": true,
  "data": {
    "order_id": "uuid",
    "order_number": "ORD-20240614-0001",
    "total": 13500,
    "currency": "VND",
    "status": "pending",
    "payment_url": "https://payment.momo.vn/pay?token=..."
  }
}
```

---

## 12. Payment Module

| Method | Endpoint | Permission | Mô tả |
|--------|----------|------------|-------|
| POST | `/payments/initiate` | `customer` | Khởi tạo thanh toán |
| GET | `/payments/:id/status` | `customer` | Kiểm tra trạng thái |
| POST | `/payments/webhook/momo` | `public` | Callback từ MoMo |
| POST | `/payments/webhook/vnpay` | `public` | Callback từ VNPay |
| POST | `/payments/webhook/stripe` | `public` | Callback từ Stripe |

---

## 13. Coupons Module

| Method | Endpoint | Permission | Mô tả |
|--------|----------|------------|-------|
| POST | `/coupons/validate` | `customer` | Kiểm tra coupon hợp lệ |
| GET | `/admin/coupons` | `admin` | Danh sách coupon |
| POST | `/admin/coupons` | `admin` | Tạo coupon |
| PUT | `/admin/coupons/:id` | `admin` | Cập nhật coupon |
| DELETE | `/admin/coupons/:id` | `admin` | Vô hiệu hóa coupon |

### POST /api/v1/coupons/validate
```json
// Request
{ "code": "SAVE10", "order_total": 150000 }

// Response 200
{
  "success": true,
  "data": {
    "code": "SAVE10",
    "type": "percent",
    "value": 10,
    "discount_amount": 15000,
    "final_total": 135000
  }
}
```

---

## 14. Loyalty Module

| Method | Endpoint | Permission | Mô tả |
|--------|----------|------------|-------|
| GET | `/loyalty/me` | `customer` | Điểm & hạng của tôi |
| GET | `/loyalty/me/transactions` | `customer` | Lịch sử điểm |
| POST | `/admin/loyalty/adjust` | `admin` | Điều chỉnh điểm thủ công |

---

## 15. Affiliate Module

| Method | Endpoint | Permission | Mô tả |
|--------|----------|------------|-------|
| POST | `/affiliate/register` | `customer` | Đăng ký affiliate |
| GET | `/affiliate/me` | `affiliate` | Thông tin affiliate |
| GET | `/affiliate/me/commissions` | `affiliate` | Hoa hồng của tôi |
| POST | `/affiliate/me/payout` | `affiliate` | Yêu cầu rút tiền |
| GET | `/admin/affiliates` | `admin` | Tất cả affiliates |
| PATCH | `/admin/payouts/:id` | `admin` | Xử lý payout |

---

## 16. SEO Module

| Method | Endpoint | Permission | Mô tả |
|--------|----------|------------|-------|
| GET | `/seo/sitemap.xml` | `public` | XML Sitemap |
| GET | `/seo/robots.txt` | `public` | robots.txt |
| GET | `/admin/seo/settings` | `admin` | Cài đặt SEO |
| PATCH | `/admin/seo/settings` | `admin` | Cập nhật cài đặt SEO |
| GET | `/admin/seo/redirects` | `admin` | Danh sách redirect |
| POST | `/admin/seo/redirects` | `admin` | Thêm redirect |

---

## 17. Settings Module

| Method | Endpoint | Permission | Mô tả |
|--------|----------|------------|-------|
| GET | `/settings` | `public` | Cài đặt công khai |
| GET | `/admin/settings` | `admin` | Tất cả cài đặt |
| PATCH | `/admin/settings` | `admin` | Cập nhật cài đặt |

---

## 18. Analytics Module

| Method | Endpoint | Permission | Mô tả |
|--------|----------|------------|-------|
| GET | `/admin/analytics/overview` | `admin` | Tổng quan dashboard |
| GET | `/admin/analytics/revenue` | `admin` | Doanh thu theo thời gian |
| GET | `/admin/analytics/top-games` | `admin` | Game bán chạy nhất |
| GET | `/admin/analytics/users` | `admin` | Thống kê người dùng |

---

## 19. Notifications Module

| Method | Endpoint | Permission | Mô tả |
|--------|----------|------------|-------|
| GET | `/notifications/me` | `authenticated` | Thông báo của tôi |
| POST | `/notifications/me/read-all` | `authenticated` | Đánh dấu đọc tất cả |
| PATCH | `/notifications/:id/read` | `authenticated` | Đánh dấu đọc |

---

## 20. Support Module

| Method | Endpoint | Permission | Mô tả |
|--------|----------|------------|-------|
| POST | `/support/contact` | `public` | Gửi form liên hệ |
| GET | `/support/faq` | `public` | Danh sách FAQ |
| GET | `/admin/support/contacts` | `admin` | Danh sách liên hệ |

---

## 21. Audit Log Module

| Method | Endpoint | Permission | Mô tả |
|--------|----------|------------|-------|
| GET | `/admin/audit-logs` | `super_admin` | Toàn bộ audit log |

---

## 22. Search Module

| Method | Endpoint | Permission | Mô tả |
|--------|----------|------------|-------|
| GET | `/search` | `public` | Tìm kiếm toàn cục |

### GET /api/v1/search
```
Query params:
  q=liên quân
  type=game,post   (optional filter)
  page=1&limit=10
```

---

## Tài liệu liên quan

- [SYSTEM_ARCHITECTURE.md](./SYSTEM_ARCHITECTURE.md) — Kiến trúc
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) — Database tables
- [SECURITY_GUIDELINES.md](./SECURITY_GUIDELINES.md) — Auth & RBAC
