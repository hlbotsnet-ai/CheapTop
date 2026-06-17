# DATABASE SCHEMA

> Game Top-Up Platform — Thiết kế cơ sở dữ liệu chi tiết  
> Database: PostgreSQL · ORM: Prisma · Convention: UUID PK, soft delete

---

## 1. Quy tắc chung

| Quy tắc | Áp dụng |
|---------|---------|
| Primary key | `UUID` (gen bởi `gen_random_uuid()`) |
| Timestamps | `created_at TIMESTAMPTZ DEFAULT now()` |
| Timestamps | `updated_at TIMESTAMPTZ` (auto-update trigger) |
| Soft delete | `deleted_at TIMESTAMPTZ NULL` (NULL = active) |
| String IDs | `VARCHAR(255)` hoặc `TEXT` |
| Money | `NUMERIC(12,2)` (không dùng FLOAT) |
| Enum | PostgreSQL native `ENUM` type hoặc `VARCHAR` + check constraint |
| Naming | `snake_case` cho tất cả tables và columns |

---

## 2. Domain: Core (Auth & RBAC)

### `users`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `email` | VARCHAR(255) | UNIQUE, NOT NULL |
| `password_hash` | TEXT | NOT NULL |
| `name` | VARCHAR(255) | NOT NULL |
| `avatar_url` | TEXT | NULL |
| `phone` | VARCHAR(20) | NULL |
| `is_active` | BOOLEAN | DEFAULT true |
| `is_verified` | BOOLEAN | DEFAULT false |
| `two_fa_secret` | TEXT | NULL |
| `two_fa_enabled` | BOOLEAN | DEFAULT false |
| `last_login_at` | TIMESTAMPTZ | NULL |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |
| `updated_at` | TIMESTAMPTZ | AUTO |
| `deleted_at` | TIMESTAMPTZ | NULL |

Indexes: `email`, `deleted_at`

---

### `roles`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `name` | VARCHAR(50) | UNIQUE, NOT NULL |
| `description` | TEXT | NULL |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |
| `updated_at` | TIMESTAMPTZ | AUTO |

Default roles: `super_admin`, `admin`, `editor`, `viewer`, `customer`

---

### `permissions`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `name` | VARCHAR(100) | UNIQUE, NOT NULL |
| `resource` | VARCHAR(50) | NOT NULL |
| `action` | VARCHAR(20) | NOT NULL (`create/read/update/delete`) |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |

---

### `role_permissions`
| Column | Type | Constraints |
|--------|------|-------------|
| `role_id` | UUID | FK → roles.id |
| `permission_id` | UUID | FK → permissions.id |

PK: `(role_id, permission_id)`

---

### `user_roles`
| Column | Type | Constraints |
|--------|------|-------------|
| `user_id` | UUID | FK → users.id |
| `role_id` | UUID | FK → roles.id |
| `assigned_at` | TIMESTAMPTZ | DEFAULT now() |

PK: `(user_id, role_id)`

---

## 3. Domain: CMS

### `pages`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `title` | VARCHAR(255) | NOT NULL |
| `slug` | VARCHAR(255) | UNIQUE, NOT NULL |
| `status` | VARCHAR(20) | `draft/published/archived` |
| `template` | VARCHAR(50) | NULL |
| `meta_title` | VARCHAR(255) | NULL |
| `meta_description` | TEXT | NULL |
| `published_at` | TIMESTAMPTZ | NULL |
| `created_by` | UUID | FK → users.id |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |
| `updated_at` | TIMESTAMPTZ | AUTO |
| `deleted_at` | TIMESTAMPTZ | NULL |

Indexes: `slug`, `status`, `deleted_at`

---

### `page_versions`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `page_id` | UUID | FK → pages.id |
| `version_number` | INTEGER | NOT NULL |
| `content` | JSONB | NOT NULL |
| `created_by` | UUID | FK → users.id |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |

---

### `page_blocks`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `page_id` | UUID | FK → pages.id |
| `block_type` | VARCHAR(50) | NOT NULL |
| `props` | JSONB | NOT NULL |
| `sort_order` | INTEGER | NOT NULL |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |
| `updated_at` | TIMESTAMPTZ | AUTO |

Block types: `hero, heading, text, button, gallery, video, grid, card, faq, countdown, cta, pricing, team, feature, timeline, testimonials, logos, stats`

---

### `menus`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `name` | VARCHAR(100) | NOT NULL |
| `location` | VARCHAR(50) | NOT NULL (`header/footer/sidebar`) |
| `is_active` | BOOLEAN | DEFAULT true |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |
| `updated_at` | TIMESTAMPTZ | AUTO |

---

### `menu_items`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `menu_id` | UUID | FK → menus.id |
| `parent_id` | UUID | FK → menu_items.id, NULL = root |
| `label` | VARCHAR(100) | NOT NULL |
| `url` | VARCHAR(500) | NULL |
| `page_id` | UUID | FK → pages.id, NULL |
| `sort_order` | INTEGER | NOT NULL |
| `target` | VARCHAR(10) | `_self/_blank` |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |

---

## 4. Domain: Media

### `media`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `filename` | VARCHAR(255) | NOT NULL |
| `original_name` | VARCHAR(255) | NOT NULL |
| `mime_type` | VARCHAR(100) | NOT NULL |
| `size_bytes` | BIGINT | NOT NULL |
| `url` | TEXT | NOT NULL |
| `storage_path` | TEXT | NOT NULL |
| `folder_id` | UUID | FK → folders.id, NULL |
| `uploaded_by` | UUID | FK → users.id |
| `alt_text` | VARCHAR(255) | NULL |
| `width` | INTEGER | NULL |
| `height` | INTEGER | NULL |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |
| `deleted_at` | TIMESTAMPTZ | NULL |

---

### `folders`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `name` | VARCHAR(100) | NOT NULL |
| `parent_id` | UUID | FK → folders.id, NULL = root |
| `created_by` | UUID | FK → users.id |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |

---

### `tags`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `name` | VARCHAR(100) | UNIQUE, NOT NULL |
| `slug` | VARCHAR(100) | UNIQUE, NOT NULL |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |

---

## 5. Domain: Marketing

### `banners`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `title` | VARCHAR(255) | NOT NULL |
| `image_id` | UUID | FK → media.id |
| `link_url` | TEXT | NULL |
| `position` | VARCHAR(50) | NOT NULL |
| `sort_order` | INTEGER | DEFAULT 0 |
| `is_active` | BOOLEAN | DEFAULT true |
| `starts_at` | TIMESTAMPTZ | NULL |
| `ends_at` | TIMESTAMPTZ | NULL |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |
| `updated_at` | TIMESTAMPTZ | AUTO |
| `deleted_at` | TIMESTAMPTZ | NULL |

---

### `posts`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `title` | VARCHAR(255) | NOT NULL |
| `slug` | VARCHAR(255) | UNIQUE, NOT NULL |
| `excerpt` | TEXT | NULL |
| `content` | TEXT | NOT NULL |
| `cover_image_id` | UUID | FK → media.id, NULL |
| `status` | VARCHAR(20) | `draft/published/archived` |
| `category_id` | UUID | FK → categories.id, NULL |
| `author_id` | UUID | FK → users.id |
| `meta_title` | VARCHAR(255) | NULL |
| `meta_description` | TEXT | NULL |
| `published_at` | TIMESTAMPTZ | NULL |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |
| `updated_at` | TIMESTAMPTZ | AUTO |
| `deleted_at` | TIMESTAMPTZ | NULL |

Indexes: `slug`, `status`, `category_id`, `author_id`

---

### `categories`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `name` | VARCHAR(100) | NOT NULL |
| `slug` | VARCHAR(100) | UNIQUE, NOT NULL |
| `parent_id` | UUID | FK → categories.id, NULL |
| `description` | TEXT | NULL |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |

---

### `post_tags`
| Column | Type | Constraints |
|--------|------|-------------|
| `post_id` | UUID | FK → posts.id |
| `tag_id` | UUID | FK → tags.id |

PK: `(post_id, tag_id)`

---

## 6. Domain: Games

### `game_categories`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `name` | VARCHAR(100) | NOT NULL |
| `slug` | VARCHAR(100) | UNIQUE, NOT NULL |
| `icon_url` | TEXT | NULL |
| `sort_order` | INTEGER | DEFAULT 0 |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |

---

### `games`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `name` | VARCHAR(255) | NOT NULL |
| `slug` | VARCHAR(255) | UNIQUE, NOT NULL |
| `description` | TEXT | NULL |
| `thumbnail_id` | UUID | FK → media.id, NULL |
| `category_id` | UUID | FK → game_categories.id |
| `platform` | VARCHAR(50) | `mobile/pc/console/all` |
| `is_featured` | BOOLEAN | DEFAULT false |
| `is_active` | BOOLEAN | DEFAULT true |
| `sort_order` | INTEGER | DEFAULT 0 |
| `meta_title` | VARCHAR(255) | NULL |
| `meta_description` | TEXT | NULL |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |
| `updated_at` | TIMESTAMPTZ | AUTO |
| `deleted_at` | TIMESTAMPTZ | NULL |

Indexes: `slug`, `category_id`, `is_active`, `is_featured`

---

### `packages`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `game_id` | UUID | FK → games.id |
| `name` | VARCHAR(255) | NOT NULL |
| `description` | TEXT | NULL |
| `price` | NUMERIC(12,2) | NOT NULL |
| `original_price` | NUMERIC(12,2) | NULL |
| `currency` | VARCHAR(3) | DEFAULT 'VND' |
| `sku` | VARCHAR(100) | UNIQUE, NOT NULL |
| `stock_type` | VARCHAR(20) | `unlimited/limited` |
| `stock_qty` | INTEGER | NULL |
| `is_active` | BOOLEAN | DEFAULT true |
| `sort_order` | INTEGER | DEFAULT 0 |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |
| `updated_at` | TIMESTAMPTZ | AUTO |
| `deleted_at` | TIMESTAMPTZ | NULL |

---

## 7. Domain: Commerce

### `products`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `package_id` | UUID | FK → packages.id |
| `name` | VARCHAR(255) | NOT NULL |
| `price` | NUMERIC(12,2) | NOT NULL |
| `currency` | VARCHAR(3) | DEFAULT 'VND' |
| `is_active` | BOOLEAN | DEFAULT true |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |

---

### `carts`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `user_id` | UUID | FK → users.id, NULL (guest) |
| `session_id` | VARCHAR(255) | NULL (guest cart) |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |
| `updated_at` | TIMESTAMPTZ | AUTO |

---

### `orders`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `order_number` | VARCHAR(50) | UNIQUE, NOT NULL |
| `user_id` | UUID | FK → users.id |
| `status` | VARCHAR(30) | `pending/processing/completed/cancelled/refunded` |
| `subtotal` | NUMERIC(12,2) | NOT NULL |
| `discount_amount` | NUMERIC(12,2) | DEFAULT 0 |
| `total` | NUMERIC(12,2) | NOT NULL |
| `currency` | VARCHAR(3) | DEFAULT 'VND' |
| `coupon_id` | UUID | FK → coupons.id, NULL |
| `notes` | TEXT | NULL |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |
| `updated_at` | TIMESTAMPTZ | AUTO |

Indexes: `order_number`, `user_id`, `status`

---

### `order_items`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `order_id` | UUID | FK → orders.id |
| `product_id` | UUID | FK → products.id |
| `quantity` | INTEGER | NOT NULL DEFAULT 1 |
| `unit_price` | NUMERIC(12,2) | NOT NULL |
| `total_price` | NUMERIC(12,2) | NOT NULL |
| `game_account` | VARCHAR(255) | NULL (thông tin tài khoản game) |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |

---

### `payments`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `order_id` | UUID | FK → orders.id |
| `gateway` | VARCHAR(50) | NOT NULL (`momo/vnpay/stripe/etc`) |
| `gateway_transaction_id` | VARCHAR(255) | NULL |
| `amount` | NUMERIC(12,2) | NOT NULL |
| `currency` | VARCHAR(3) | DEFAULT 'VND' |
| `status` | VARCHAR(20) | `pending/success/failed/refunded` |
| `paid_at` | TIMESTAMPTZ | NULL |
| `payload` | JSONB | NULL (raw gateway response) |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |
| `updated_at` | TIMESTAMPTZ | AUTO |

---

### `coupons`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `code` | VARCHAR(50) | UNIQUE, NOT NULL |
| `type` | VARCHAR(20) | `percent/fixed` |
| `value` | NUMERIC(12,2) | NOT NULL |
| `min_order_amount` | NUMERIC(12,2) | NULL |
| `max_discount_amount` | NUMERIC(12,2) | NULL |
| `usage_limit` | INTEGER | NULL |
| `usage_count` | INTEGER | DEFAULT 0 |
| `user_usage_limit` | INTEGER | NULL (per user) |
| `is_active` | BOOLEAN | DEFAULT true |
| `starts_at` | TIMESTAMPTZ | NULL |
| `expires_at` | TIMESTAMPTZ | NULL |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |
| `updated_at` | TIMESTAMPTZ | AUTO |

---

### `coupon_redemptions`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `coupon_id` | UUID | FK → coupons.id |
| `user_id` | UUID | FK → users.id |
| `order_id` | UUID | FK → orders.id |
| `discount_amount` | NUMERIC(12,2) | NOT NULL |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |

---

## 8. Domain: Loyalty & Affiliate

### `point_transactions`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `user_id` | UUID | FK → users.id |
| `type` | VARCHAR(20) | `earn/redeem/expire/adjust` |
| `points` | INTEGER | NOT NULL |
| `balance_after` | INTEGER | NOT NULL |
| `reference_type` | VARCHAR(50) | NULL (`order/manual/etc`) |
| `reference_id` | UUID | NULL |
| `note` | TEXT | NULL |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |

---

### `memberships`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `user_id` | UUID | FK → users.id, UNIQUE |
| `tier` | VARCHAR(20) | `bronze/silver/gold/platinum` |
| `total_points` | INTEGER | DEFAULT 0 |
| `current_points` | INTEGER | DEFAULT 0 |
| `updated_at` | TIMESTAMPTZ | AUTO |

---

### `affiliates`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `user_id` | UUID | FK → users.id, UNIQUE |
| `code` | VARCHAR(50) | UNIQUE, NOT NULL |
| `commission_rate` | NUMERIC(5,2) | NOT NULL (%) |
| `status` | VARCHAR(20) | `active/suspended` |
| `total_earned` | NUMERIC(12,2) | DEFAULT 0 |
| `total_paid` | NUMERIC(12,2) | DEFAULT 0 |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |

---

### `commissions`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `affiliate_id` | UUID | FK → affiliates.id |
| `order_id` | UUID | FK → orders.id |
| `amount` | NUMERIC(12,2) | NOT NULL |
| `status` | VARCHAR(20) | `pending/approved/paid` |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |

---

### `payouts`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `affiliate_id` | UUID | FK → affiliates.id |
| `amount` | NUMERIC(12,2) | NOT NULL |
| `method` | VARCHAR(50) | NOT NULL (`bank/momo/etc`) |
| `status` | VARCHAR(20) | `pending/processing/completed/failed` |
| `processed_at` | TIMESTAMPTZ | NULL |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |

---

## 9. Domain: System

### `audit_logs`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `user_id` | UUID | FK → users.id, NULL |
| `action` | VARCHAR(100) | NOT NULL |
| `resource` | VARCHAR(50) | NOT NULL |
| `resource_id` | UUID | NULL |
| `old_values` | JSONB | NULL |
| `new_values` | JSONB | NULL |
| `ip_address` | INET | NULL |
| `user_agent` | TEXT | NULL |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |

Indexes: `user_id`, `resource`, `created_at`

---

### `notifications`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `user_id` | UUID | FK → users.id |
| `type` | VARCHAR(50) | NOT NULL |
| `title` | VARCHAR(255) | NOT NULL |
| `body` | TEXT | NOT NULL |
| `data` | JSONB | NULL |
| `is_read` | BOOLEAN | DEFAULT false |
| `read_at` | TIMESTAMPTZ | NULL |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |

Indexes: `user_id`, `is_read`

---

### `settings`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `key` | VARCHAR(100) | UNIQUE, NOT NULL |
| `value` | JSONB | NOT NULL |
| `group` | VARCHAR(50) | NOT NULL |
| `updated_by` | UUID | FK → users.id |
| `updated_at` | TIMESTAMPTZ | AUTO |

---

### `jobs`
| Column | Type | Constraints |
|--------|------|-------------|
| `id` | UUID | PK |
| `type` | VARCHAR(100) | NOT NULL |
| `payload` | JSONB | NOT NULL |
| `status` | VARCHAR(20) | `pending/running/completed/failed` |
| `attempts` | INTEGER | DEFAULT 0 |
| `max_attempts` | INTEGER | DEFAULT 3 |
| `scheduled_at` | TIMESTAMPTZ | NOT NULL |
| `started_at` | TIMESTAMPTZ | NULL |
| `completed_at` | TIMESTAMPTZ | NULL |
| `error` | TEXT | NULL |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |

---

## 10. ERD tóm tắt (Mermaid)

```mermaid
erDiagram
    users ||--o{ user_roles : has
    roles ||--o{ user_roles : has
    roles ||--o{ role_permissions : has
    permissions ||--o{ role_permissions : has

    users ||--o{ orders : places
    orders ||--o{ order_items : contains
    order_items }|--|| products : references
    products }|--|| packages : from
    packages }|--|| games : belongs_to
    games }|--|| game_categories : categorized_by

    orders ||--o{ payments : has
    orders }o--|| coupons : uses
    coupons ||--o{ coupon_redemptions : tracked_by

    users ||--o{ memberships : has
    users ||--o{ point_transactions : earns
    users ||--o| affiliates : becomes
    affiliates ||--o{ commissions : earns
    affiliates ||--o{ payouts : receives

    users ||--o{ notifications : receives
    users ||--o{ audit_logs : generates

    pages ||--o{ page_versions : has
    pages ||--o{ page_blocks : contains
    menus ||--o{ menu_items : contains
    menu_items ||--o{ menu_items : nests

    posts }|--|| categories : belongs_to
    posts ||--o{ post_tags : has
    tags ||--o{ post_tags : used_in

    media }o--|| folders : in
```

---

## 11. Migration Strategy

- Mỗi module có folder `migrations/` riêng trong Prisma
- Schema file: `prisma/schema.prisma` — single source of truth
- Migration command: `npx prisma migrate deploy` (production)
- Migration command: `npx prisma migrate dev` (development)
- Rollback: Prisma không hỗ trợ auto-rollback — viết migration đảo ngược thủ công
- Seeding: `prisma/seed.ts` — data mẫu cho dev/staging

---

## Tài liệu liên quan

- [SYSTEM_ARCHITECTURE.md](./SYSTEM_ARCHITECTURE.md) — Kiến trúc hệ thống
- [API_SPEC.md](./API_SPEC.md) — REST endpoints
- [SECURITY_GUIDELINES.md](./SECURITY_GUIDELINES.md) — Bảo mật database
