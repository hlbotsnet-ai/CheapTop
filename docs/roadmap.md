# 🗺️ Roadmap Triển Khai — Game Top-Up Platform

> **Nguồn:** Game Top-Up Platform Master Specification  
> **Stack:** Next.js · NestJS · PostgreSQL · Prisma · Redis · Docker

---

## Tổng quan theo Phase

| Phase | Tên | Mục tiêu chính | Modules | Ưu tiên |
|-------|-----|----------------|---------|---------|
| **1** | CMS & Hạ tầng nền | Dựng nền tảng quản trị nội dung cốt lõi | CMS · Pages · Menus · Media · Banners · Dashboard | 🔴 Critical |
| **2** | Builder & SEO & Analytics | Trao quyền tạo trang không cần lập trình + tối ưu tìm kiếm | Page Builder · SEO · Blog · Analytics | 🔴 Critical |
| **3** | Người dùng & Tương tác | Hệ thống tài khoản và liên lạc khách hàng | User Accounts · Contact Forms · Notifications | 🟠 High |
| **4** | Catalogue Game | Trưng bày và quản lý sản phẩm nạp game | Games · Packages · Landing Pages | 🟠 High |
| **5** | Thương mại điện tử | Xử lý đơn hàng và thanh toán trực tuyến | Cart · Orders · Payment Integration | 🟡 Medium |
| **6** | Tăng trưởng & Giữ chân | Khuyến mãi, liên kết đối tác, tích điểm | Coupons · Affiliate · Loyalty | 🟡 Medium |
| **7** | AI & Tự động hoá | Tích hợp AI cho nội dung, dịch thuật, hỗ trợ | AI Content · AI Translation · AI Support | 🔵 Low |
| **8** | Mở rộng toàn cầu | Vận hành đa quốc gia, hiệu năng cao | Multi-language · Multi-currency · CDN · HA | 🔵 Low |

---

## Chi tiết từng Phase

### Phase 1 — CMS & Hạ tầng nền

| Hạng mục | Chi tiết |
|----------|----------|
| **Modules** | `cms` · `pages` · `menus` · `media` · `banners` · `settings` · `audit` |
| **Database tables** | `users` · `roles` · `permissions` · `role_permissions` · `user_roles` · `pages` · `page_versions` · `page_blocks` · `menus` · `menu_items` · `media` · `folders` · `tags` · `banners` · `settings` · `audit_logs` |
| **Admin UI** | Sidebar · Header · Breadcrumb · Search · Notifications · User Menu |
| **Bảo mật** | HTTPS · JWT · Refresh Token · RBAC · 2FA · Rate Limit · Password Hash (Argon2/bcrypt) · CSRF/XSS Protection |
| **DevOps** | Docker hóa toàn bộ · CI/CD pipeline: `Commit → Lint → Test → Build → Docker Image → Push → Deploy → Smoke Test` |
| **Test** | Unit test coverage > 80% · Integration test (API ↔ DB) |
| **Output** | Hệ thống CMS vận hành được, quản trị nội dung không cần lập trình |

---

### Phase 2 — Page Builder · SEO · Blog · Analytics

| Hạng mục | Chi tiết |
|----------|----------|
| **Modules** | `builder` · `seo` · `blog` · `analytics` |
| **Page Builder blocks** | Hero · Heading · Text · Button · Gallery · Video · Grid · Card · FAQ · Countdown · CTA · Pricing · Team · Feature · Timeline · Testimonials · Logos · Stats |
| **Page Builder tính năng** | Drag & Drop · Duplicate · Undo/Redo · Save as Template · Import/Export JSON |
| **Database tables** | `posts` · `categories` · `post_tags` |
| **Output** | Biên tập viên tự xây trang landing, bài viết blog; traffic tự nhiên từ SEO |

---

### Phase 3 — Người dùng & Tương tác

| Hạng mục | Chi tiết |
|----------|----------|
| **Modules** | `user` · `auth` · `notifications` · `support` |
| **Tính năng** | Đăng ký / Đăng nhập · Hồ sơ người dùng · Contact Form · FAQ Builder · Notification Center |
| **End-to-End test** | Đăng nhập · Tạo trang · Upload ảnh · Đăng bài · Chỉnh menu |
| **Output** | Người dùng có tài khoản, nhận thông báo, liên hệ được với hỗ trợ |

---

### Phase 4 — Catalogue Game

| Hạng mục | Chi tiết |
|----------|----------|
| **Modules** | `games` · `products` |
| **Database tables** | `games` · `game_categories` · `packages` · `products` |
| **Admin** | Quản lý Game · Quản lý Gói nạp trong Sidebar |
| **Output** | Trang giới thiệu đầy đủ game và gói nạp, sẵn sàng bán hàng |

---

### Phase 5 — Thương mại điện tử

| Hạng mục | Chi tiết |
|----------|----------|
| **Modules** | `orders` · `payment` |
| **Database tables** | `carts` · `orders` · `order_items` · `payments` |
| **API** | `POST /api/orders` · `GET /api/orders/{id}` · `POST /api/payment` |
| **Performance test** | Stress Test · Load Test · Spike Test |
| **Output** | Người dùng đặt hàng và thanh toán trực tuyến thành công |

---

### Phase 6 — Tăng trưởng & Giữ chân

| Hạng mục | Chi tiết |
|----------|----------|
| **Modules** | `coupons` · `affiliate` · `loyalty` |
| **Database tables** | `coupons` · `coupon_redemptions` · `point_transactions` · `memberships` · `affiliates` · `commissions` · `payouts` |
| **Tính năng** | Mã giảm giá · Hệ thống hoa hồng affiliate · Tích điểm thành viên |
| **Output** | Tăng tỷ lệ quay lại, mở rộng kênh bán qua đối tác |

---

### Phase 7 — AI & Tự động hoá

| Hạng mục | Chi tiết |
|----------|----------|
| **Modules** | `ai` |
| **Tính năng** | AI Content Generation · AI Translation · AI Support (chatbot) |
| **Output** | Giảm tải vận hành nội dung và chăm sóc khách hàng |

---

### Phase 8 — Mở rộng toàn cầu

| Hạng mục | Chi tiết |
|----------|----------|
| **Modules** | `search` · settings đa ngôn ngữ · settings đa tiền tệ |
| **Hạ tầng** | CDN · Object Storage (S3-compatible) · High Availability · Kubernetes Ready |
| **Tính năng** | Đa ngôn ngữ (i18n) · Đa tiền tệ · Dark Mode · Search Engine (Elasticsearch/MeiliSearch) |
| **Disaster Recovery** | Rollback 1 lệnh · Encrypted Backups |
| **Output** | Nền tảng sẵn sàng vận hành toàn cầu, chịu tải cao |

---

## Sơ đồ phụ thuộc

```
Phase 1 (CMS) ──► Phase 2 (Builder/SEO) ──► Phase 3 (Users)
                                                  │
                                                  ▼
                                          Phase 4 (Games) ──► Phase 5 (Commerce)
                                                                    │
                                                                    ▼
                                                          Phase 6 (Growth)
                                                                    │
                                              ┌─────────────────────┤
                                              ▼                     ▼
                                        Phase 7 (AI)       Phase 8 (Global)
```

---

## Tech Stack theo Phase

| Thành phần | Công nghệ | Áp dụng từ |
|------------|-----------|------------|
| Frontend | Next.js + React + TypeScript | Phase 1 |
| Backend | NestJS | Phase 1 |
| Database | PostgreSQL + Prisma ORM | Phase 1 |
| Cache | Redis | Phase 1 |
| Queue | Redis Streams / RabbitMQ | Phase 2 |
| Object Storage | S3-compatible | Phase 2 |
| CDN | _(cloud provider)_ | Phase 8 |
| Search | Elasticsearch / MeiliSearch | Phase 8 |
| Container | Docker | Phase 1 |
| Orchestration | Kubernetes | Phase 8 |
| Auth | JWT + Refresh Token + 2FA | Phase 1 |
| CI/CD | GitHub Actions / GitLab CI | Phase 1 |
