# SYSTEM ARCHITECTURE

> Game Top-Up Platform — Kiến trúc hệ thống tổng thể  
> Stack: Next.js · NestJS · PostgreSQL · Prisma · Redis · Docker

---

## 1. Sơ đồ kiến trúc tổng thể

```
┌─────────────────────────────────────────────────────────────────┐
│                          CLIENT LAYER                           │
│   Browser / Mobile Browser / PWA                                │
│   Next.js (SSR + SSG + ISR)  ·  React  ·  TypeScript           │
└───────────────────────────────┬─────────────────────────────────┘
                                │ HTTPS
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                          CDN LAYER                              │
│   Static assets (JS, CSS, images, fonts)                        │
│   Edge caching · Image optimization                             │
└───────────────────────────────┬─────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                       API GATEWAY                               │
│   - Rate limiting                                               │
│   - Auth token validation (JWT)                                 │
│   - Request routing → micromodules                              │
│   - Request logging                                             │
│   - CORS enforcement                                            │
└──────────┬──────────────────────────────────┬───────────────────┘
           │                                  │
           ▼                                  ▼
┌──────────────────────┐        ┌─────────────────────────────────┐
│   BACKEND (NestJS)   │        │         CACHE LAYER             │
│                      │◄──────►│   Redis                         │
│   24 independent     │        │   - Session store               │
│   modules (below)    │        │   - Query cache                 │
│                      │        │   - Rate limit counters         │
└──────────┬───────────┘        │   - Queue: Redis Streams /      │
           │                    │     RabbitMQ                    │
           ▼                    └─────────────────────────────────┘
┌─────────────────────────────────────────────────────────────────┐
│                        DATA LAYER                               │
│  ┌──────────────────┐  ┌───────────────┐  ┌───────────────────┐│
│  │  PostgreSQL       │  │  Object       │  │  Search Engine    ││
│  │  (via Prisma ORM) │  │  Storage      │  │  (Elasticsearch / ││
│  │  Primary DB       │  │  S3-compat    │  │   MeiliSearch)    ││
│  └──────────────────┘  └───────────────┘  └───────────────────┘│
└─────────────────────────────────────────────────────────────────┘
           │
           ▼
┌─────────────────────────────────────────────────────────────────┐
│                     OBSERVABILITY LAYER                         │
│   Centralized Logging  ·  Monitoring  ·  Audit Log              │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. Tech Stack

| Tầng | Công nghệ | Lý do chọn |
|------|-----------|------------|
| Frontend | Next.js 14+ · React · TypeScript | SSR/SSG/ISR, SEO-ready, type-safe |
| Backend | NestJS | Module-based, DI container, decorator-driven |
| Database | PostgreSQL | ACID, relational integrity, JSON support |
| ORM | Prisma | Type-safe queries, migration management |
| Cache | Redis | In-memory, pub/sub, stream support |
| Queue | Redis Streams / RabbitMQ | Async job processing |
| Object Storage | S3-compatible (MinIO/AWS S3) | Scalable file storage |
| CDN | CloudFront / Cloudflare | Edge caching, image optimization |
| Search | Elasticsearch / MeiliSearch | Full-text search, faceted filtering |
| Container | Docker | Reproducible environments |
| Orchestration | Kubernetes | Production scaling (Phase 8) |
| Auth | JWT + Refresh Token | Stateless auth, token rotation |
| CI/CD | GitHub Actions / GitLab CI | Automated test + deploy pipeline |

---

## 3. Kiến trúc Module (24 modules)

Mỗi module là một **unit độc lập** với:
- Controller riêng
- Service riêng
- Repository riêng
- DTO riêng
- Migration riêng
- Unit Test riêng

### Bảng 24 modules

| Module | Trách nhiệm | Phase |
|--------|-------------|-------|
| `auth` | Đăng nhập, JWT, Refresh Token, 2FA, OAuth | 1 |
| `user` | Hồ sơ người dùng, RBAC roles | 1 |
| `cms` | Quản lý nội dung tổng thể | 1 |
| `pages` | Trang CMS, phiên bản, publishing | 1 |
| `menus` | Cấu trúc menu điều hướng | 1 |
| `builder` | Page Builder kéo thả, block system | 2 |
| `media` | Thư viện ảnh/file, folder, tags | 1 |
| `banners` | Quản lý banner quảng cáo | 1 |
| `games` | Danh mục game, categories | 4 |
| `products` | Gói nạp game, pricing | 4 |
| `blog` | Bài viết, categories, tags | 2 |
| `seo` | Meta tags, sitemap, schema markup | 2 |
| `settings` | Cài đặt hệ thống, theme, i18n | 1 |
| `analytics` | Thống kê lượt truy cập, conversion | 2 |
| `notifications` | Thông báo hệ thống, email, push | 3 |
| `coupons` | Mã giảm giá, điều kiện áp dụng | 6 |
| `loyalty` | Tích điểm, hạng thành viên | 6 |
| `affiliate` | Hoa hồng, commission, payout | 6 |
| `payment` | Xử lý thanh toán, gateway integration | 5 |
| `orders` | Quản lý đơn hàng, trạng thái | 5 |
| `support` | Contact form, FAQ, ticketing | 3 |
| `audit` | Ghi log hoạt động hệ thống | 1 |
| `ai` | Content generation, translation, chatbot | 7 |
| `search` | Full-text search, filtering | 8 |

---

## 4. Request Lifecycle

```
1. Browser gửi request HTTPS
        │
2. CDN kiểm tra cache (static assets)
        │
3. API Gateway nhận request:
   - Validate JWT token
   - Check rate limit (Redis counter)
   - Log request metadata
   - Route đến module phù hợp
        │
4. NestJS Module xử lý:
   - Controller nhận DTO, validate
   - Service chứa business logic
   - Repository query qua Prisma
        │
5. Cache check (Redis):
   - HIT → trả về cache
   - MISS → query PostgreSQL → lưu cache
        │
6. PostgreSQL trả dữ liệu
        │
7. Response trả về Client
        │
8. Audit Log ghi lại (async, qua Queue)
```

---

## 5. Luồng Queue (Async Jobs)

```
Trigger event (vd: order placed)
        │
        ▼
Redis Streams / RabbitMQ Queue
        │
        ▼
Worker Consumer (NestJS):
  - Send email notification
  - Update analytics
  - Sync search index
  - Generate AI content
  - Process payment webhook
```

---

## 6. Module Dependency Map

```
auth ◄── user ◄── (tất cả modules yêu cầu auth)
                         │
              ┌──────────┴──────────┐
              ▼                     ▼
         cms group              commerce group
    pages · menus · media    orders · payment
    banners · blog · seo     coupons · loyalty
    builder · analytics      affiliate
              │
              ▼
         support · notifications · audit
              │
              ▼
         ai · search (Phase 7-8)
```

---

## 7. Môi trường triển khai

| Môi trường | Mục đích | Database |
|------------|----------|----------|
| `local` | Developer local | Docker Compose |
| `development` | Integration testing | Shared dev DB |
| `staging` | Pre-production QA | Staging DB (clone prod) |
| `production` | Live traffic | Production PostgreSQL cluster |

---

## Tài liệu liên quan

- [roadmap.md](./roadmap.md) — Phase timeline
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) — Chi tiết database
- [API_SPEC.md](./API_SPEC.md) — REST API endpoints
- [DEPLOYMENT.md](./DEPLOYMENT.md) — Docker & CI/CD
