# CheapTop — Implementation Roadmap

## Phase 1 — Critical Fixes
- [x] 1.1 Enable CORS in `apps/api/src/main.ts`
- [x] 1.2 `AuthService.login()` returns `user` object alongside tokens
- [x] 1.3 Fix analytics field mismatch (`by_type` → `events_by_type`, `top_pages[].views` → `count`, add `unique_sessions`)
- [x] 1.4 Fix order field mismatch — align `total` ↔ `total_amount` across DB + API + frontend type

## Phase 2 — DB Schema Gaps
- [x] 2.1 Add `is_featured Boolean @default(false)` to `Game` model
- [x] 2.2 Add `genre String?` to `Game` model
- [x] 2.3 Add `cover_image String?` to `Post` model
- [x] 2.4 Run `prisma migrate dev` to apply changes

## Phase 3 — Missing Frontend Pages
- [x] 3.1 `/register` page — form calling `POST /api/v1/auth/register`
- [x] 3.2 `/games/[slug]` page — game detail + packages + top-up flow
- [x] 3.3 `/blog/[slug]` page — post detail with full content

## Phase 4 — Wire Up Disconnected Data
- [x] 4.1 `FeaturedGames` — fetch from `GET /api/v1/games?is_featured=true`
- [x] 4.2 Games page genre filter — load categories from API
- [x] 4.3 Analytics tracking — `usePageTracking` hook + `TrackingProvider`

## Phase 5 — Security
- [x] 5.1 `middleware.ts` in Next.js — server-side guard for `/admin/*` routes
- [x] 5.2 Payment webhook signature verification (MoMo / VNPay / Stripe) — `WebhookSignatureGuard`
- [x] 5.3 Rate limiting via `@nestjs/throttler` — global guard (short: 10/s, medium: 200/min)

## Phase 6 — Stubbed Backend Features
- [x] 6.1 Payment redirect URLs — VNPay (SHA512 HMAC) + MoMo (SHA256 HMAC) returning actual `payment_url`
- [x] 6.2 Email notifications via nodemailer — order confirmation + contact form auto-reply (`MailService`)
- [x] 6.3 Fix `onSuccess` deprecation in TanStack Query v5 (`admin/settings/page.tsx`) — replaced with `useEffect`

---

## Status
- Phase 1: ✅ Complete
- Phase 2: ✅ Complete
- Phase 3: ✅ Complete
- Phase 4: ✅ Complete
- Phase 5: ✅ Complete
- Phase 6: ✅ Complete

## New files created
| File | Purpose |
|---|---|
| `apps/web/src/app/register/page.tsx` | Register form |
| `apps/web/src/app/games/[slug]/page.tsx` | Game detail + top-up |
| `apps/web/src/app/blog/[slug]/page.tsx` | Blog post detail |
| `apps/web/src/hooks/usePageTracking.ts` | Analytics page-view hook |
| `apps/web/src/middleware.ts` | Admin route guard |
| `apps/api/src/orders/guards/webhook-signature.guard.ts` | HMAC webhook verification |
| `apps/api/src/orders/payment-url.service.ts` | VNPay + MoMo URL builder |
| `apps/api/src/mail/mail.service.ts` | Nodemailer email service |
| `apps/api/src/mail/mail.module.ts` | Mail module |

## Required env vars
```
# API
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your@email.com
SMTP_PASS=app-password
MAIL_FROM_NAME=CheapTop
MAIL_FROM_EMAIL=no-reply@cheaptop.vn

VNPAY_TMN_CODE=...
VNPAY_HASH_SECRET=...
VNPAY_WEBHOOK_SECRET=...
VNPAY_URL=https://sandbox.vnpayment.vn/paymentv2/vpcpay.html

MOMO_PARTNER_CODE=...
MOMO_ACCESS_KEY=...
MOMO_SECRET_KEY=...
MOMO_WEBHOOK_SECRET=...
MOMO_URL=https://test-payment.momo.vn/v2/gateway/api/create

# Web
WEB_URL=http://localhost:3000
API_URL=http://localhost:3001
```
