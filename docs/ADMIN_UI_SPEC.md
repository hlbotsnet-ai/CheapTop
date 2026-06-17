# ADMIN UI SPECIFICATION

> Game Top-Up Platform — Đặc tả giao diện quản trị  
> Framework: Next.js · UI: React + TypeScript · Auth: RBAC

---

## 1. Layout chính

```
┌──────────────────────────────────────────────────────────────────┐
│  HEADER                                                          │
│  [≡ Logo]  [Search...]           [🔔 3] [⚙] [Avatar ▾ Admin]  │
├────────────┬─────────────────────────────────────────────────────┤
│            │  Breadcrumb: Dashboard > Games > Liên Quân Mobile   │
│  SIDEBAR   ├─────────────────────────────────────────────────────┤
│            │                                                      │
│  Navigation│  CONTENT AREA                                        │
│  (19 items)│                                                      │
│            │                                                      │
│            │                                                      │
│            │                                                      │
└────────────┴─────────────────────────────────────────────────────┘
```

### Header
| Thành phần | Chức năng |
|------------|-----------|
| Logo | Link về Dashboard |
| Sidebar toggle | Thu gọn/mở rộng sidebar |
| Global search | Tìm kiếm toàn bộ nội dung admin |
| Notification bell | Badge count unread · Click mở panel |
| Settings icon | Link đến Settings |
| User avatar + name | Dropdown: Profile / Change Password / Logout |

### Sidebar — 19 mục
| # | Menu item | Icon | Permission |
|---|-----------|------|------------|
| 1 | Dashboard | 📊 | all |
| 2 | Pages | 📄 | editor+ |
| 3 | Builder | 🧱 | editor+ |
| 4 | Menus | 🗂 | editor+ |
| 5 | Media | 🖼 | editor+ |
| 6 | Banners | 📢 | editor+ |
| 7 | Games | 🎮 | admin+ |
| 8 | Packages | 📦 | admin+ |
| 9 | Blog | ✍️ | editor+ |
| 10 | SEO | 🔍 | admin+ |
| 11 | Analytics | 📈 | admin+ |
| 12 | Users | 👥 | admin+ |
| 13 | Roles | 🛡 | super_admin |
| 14 | Coupons | 🎟 | admin+ |
| 15 | Affiliate | 🤝 | admin+ |
| 16 | Loyalty | ⭐ | admin+ |
| 17 | Orders | 🛒 | admin+ |
| 18 | Settings | ⚙️ | admin+ |
| 19 | Logs | 📋 | super_admin |

---

## 2. Màn hình Dashboard (/)

### Widgets hàng 1 — KPI cards
| Card | Dữ liệu | Màu |
|------|---------|-----|
| Tổng doanh thu hôm nay | `₫ 12,500,000` | Xanh |
| Đơn hàng hôm nay | `47` | Cam |
| Users mới hôm nay | `23` | Tím |
| Games đang hoạt động | `156` | Xanh lá |

### Widgets hàng 2
- Biểu đồ doanh thu 7 ngày (line chart)
- Top 5 game bán chạy nhất (bar chart)

### Widgets hàng 3
- 10 đơn hàng gần nhất (table: order_number, user, total, status, time)
- Thông báo hệ thống gần đây

---

## 3. Màn hình Pages (/admin/pages)

### Danh sách trang
- Table: Title | Slug | Status | Author | Updated At | Actions
- Filter: status (draft/published/archived) · search
- Sort: by title, updated_at
- Actions per row: Edit | View | Duplicate | Delete

### Tạo/Sửa trang (/admin/pages/new · /admin/pages/:id)
| Field | Type | Required |
|-------|------|----------|
| Title | Text input | ✅ |
| Slug | Text input (auto-generated) | ✅ |
| Template | Select | ✅ |
| Status | Select (draft/published) | ✅ |
| Published At | Date-time picker | ❌ |
| Meta Title | Text input (max 60 chars) | ❌ |
| Meta Description | Textarea (max 160 chars) | ❌ |

**Buttons:** Save Draft · Preview · Publish · View Versions

---

## 4. Màn hình Page Builder (/admin/builder/:pageId)

### Layout Builder
```
┌─────────────────────────────────────────────────────────────────┐
│  ← Quay lại  [Page: Trang chủ]         [Undo][Redo]  [Save][Publish]│
├──────────────┬──────────────────────────────────┬───────────────┤
│  BLOCK PANEL │  CANVAS                           │  PROPS PANEL  │
│              │                                   │               │
│  ○ Hero      │  ┌─────────────────────────────┐  │  Selected:    │
│  ○ Heading   │  │  [Hero Block]               │  │  Hero Block   │
│  ○ Text      │  │  drag to reorder ↕          │  │               │
│  ○ Button    │  └─────────────────────────────┘  │  Title: [   ] │
│  ○ Gallery   │  ┌─────────────────────────────┐  │  Subtitle:[  ]│
│  ○ Video     │  │  [Text Block]               │  │  BG Color:[  ]│
│  ○ Grid      │  └─────────────────────────────┘  │  CTA Label:[  │
│  ○ Card      │                                   │  CTA URL: [  ]│
│  ○ FAQ       │  [+ Add Block]                    │               │
│  ○ ...       │                                   │  [Duplicate]  │
│              │                                   │  [Delete]     │
│  [Templates] │                                   │               │
└──────────────┴──────────────────────────────────┴───────────────┘
```

### 19 Block Types
| Block | Mô tả |
|-------|-------|
| Hero | Banner lớn với tiêu đề, subtitle, CTA button, background image |
| Heading | Tiêu đề section (H1-H6) |
| Text | Nội dung văn bản rich-text |
| Button | Nút CTA đơn lẻ |
| Gallery | Lưới ảnh (2-4 cột) |
| Video | Nhúng video (YouTube/direct URL) |
| Grid | Layout dạng lưới tùy chỉnh |
| Card | Card với ảnh, tiêu đề, mô tả, link |
| FAQ | Accordion câu hỏi thường gặp |
| Countdown | Đếm ngược đến thời điểm |
| CTA | Call-to-action với background màu |
| Pricing | Bảng so sánh gói giá |
| Team | Giới thiệu team members |
| Feature | Liệt kê tính năng với icon |
| Timeline | Dòng thời gian sự kiện |
| Testimonials | Nhận xét / đánh giá khách hàng |
| Logos | Lưới logo đối tác |
| Stats | Số liệu nổi bật |

### Toolbar actions
| Action | Phím tắt | Mô tả |
|--------|----------|-------|
| Undo | Ctrl+Z | Hoàn tác thao tác cuối |
| Redo | Ctrl+Y | Làm lại |
| Save | Ctrl+S | Lưu draft |
| Preview | Ctrl+P | Xem trước trang |
| Save as Template | — | Lưu layout làm template tái sử dụng |
| Export JSON | — | Xuất cấu trúc trang ra file JSON |
| Import JSON | — | Nhập từ file JSON |

---

## 5. Màn hình Media Library (/admin/media)

### Giao diện
- Tabs: All Files | Images | Videos | Documents
- Folder tree (sidebar trái)
- Grid/List view toggle
- Upload button (drag & drop hoặc click)
- Search file by name
- Filter by: type, folder, date

### Actions per file
- View full size
- Copy URL
- Edit (alt text, folder)
- Delete

---

## 6. Màn hình Games (/admin/games)

### Danh sách game
- Table: Thumbnail | Name | Category | Platform | Status | Packages | Actions
- Filter: category, platform, is_active, is_featured
- Bulk actions: Activate / Deactivate

### Tạo/Sửa game
| Field | Type | Required |
|-------|------|----------|
| Name | Text | ✅ |
| Slug | Text (auto) | ✅ |
| Category | Select | ✅ |
| Platform | Select (mobile/pc/console/all) | ✅ |
| Description | Rich text editor | ❌ |
| Thumbnail | Media picker | ❌ |
| Is Featured | Toggle | ❌ |
| Is Active | Toggle | ✅ |
| Meta Title | Text | ❌ |
| Meta Description | Textarea | ❌ |

---

## 7. Màn hình Packages (/admin/games/:id/packages)

| Field | Type | Required |
|-------|------|----------|
| Name | Text | ✅ |
| SKU | Text | ✅ |
| Price | Number (VND) | ✅ |
| Original Price | Number | ❌ |
| Stock Type | Radio (unlimited/limited) | ✅ |
| Stock Qty | Number (nếu limited) | ❌ |
| Is Active | Toggle | ✅ |

---

## 8. Màn hình Orders (/admin/orders)

### Danh sách đơn hàng
- Table: Order # | Customer | Items | Total | Status | Payment | Date | Actions
- Filter: status, payment method, date range
- Export CSV

### Chi tiết đơn (/admin/orders/:id)
- Thông tin đơn hàng (order number, date, status)
- Customer info (name, email, phone)
- Items table (game, package, qty, price, game account)
- Payment info (method, gateway txn ID, status, paid at)
- Coupon applied
- Timeline trạng thái đơn
- Actions: Update status · Refund

### RBAC
| Action | Min Role |
|--------|----------|
| View list | admin |
| View detail | admin |
| Update status | admin |
| Refund | super_admin |

---

## 9. Màn hình Users (/admin/users)

- Table: Avatar | Name | Email | Roles | Status | Registered | Actions
- Filter: role, is_active, date range
- Actions: Edit | Activate/Deactivate | Delete (soft)

### Modal: Gán Role
- Checkbox list roles
- Save changes

---

## 10. Màn hình Coupons (/admin/coupons)

### Table
Code | Type | Value | Usage | Expires | Status | Actions

### Tạo coupon
| Field | Type |
|-------|------|
| Code | Text (auto-generate hoặc custom) |
| Type | Select (percent/fixed) |
| Value | Number |
| Min Order Amount | Number |
| Max Discount | Number |
| Usage Limit | Number |
| Per User Limit | Number |
| Starts At | DateTime |
| Expires At | DateTime |
| Is Active | Toggle |

---

## 11. Màn hình Analytics (/admin/analytics)

### Tabs
1. **Overview** — KPI summary
2. **Revenue** — Line chart + table by day/week/month
3. **Top Games** — Bar chart + table rank
4. **Users** — Registrations, active users, retention
5. **Orders** — Funnel, completion rate, avg order value

### Filters
- Date range picker
- Compare với kỳ trước

---

## 12. Màn hình Settings (/admin/settings)

### Tabs
| Tab | Fields |
|-----|--------|
| General | Site name, description, logo, favicon, contact email |
| SEO | Default meta title, description, robots |
| Theme | Primary color, dark mode toggle |
| Payment | Gateway keys (MoMo, VNPay, Stripe) — masked |
| Email | SMTP config, from name, from email |
| i18n | Default language, enabled languages |
| Loyalty | Points per VND, tier thresholds |
| Affiliate | Default commission rate |

**Lưu ý:** Fields nhạy cảm (API keys) hiển thị dạng masked `****`, cần click "Reveal" để xem.

---

## 13. Màn hình Audit Logs (/admin/logs)

- Table: Timestamp | User | Action | Resource | Resource ID | IP
- Filter: user, action type, resource, date range
- Click row → JSON diff viewer (old values vs new values)
- Export CSV

Permission: `super_admin` only

---

## 14. RBAC Summary

| Màn hình | viewer | editor | admin | super_admin |
|----------|--------|--------|-------|-------------|
| Dashboard | ✅ | ✅ | ✅ | ✅ |
| Pages (view) | ✅ | ✅ | ✅ | ✅ |
| Pages (edit/publish) | ❌ | ✅ | ✅ | ✅ |
| Builder | ❌ | ✅ | ✅ | ✅ |
| Media | ❌ | ✅ | ✅ | ✅ |
| Games | ❌ | ❌ | ✅ | ✅ |
| Orders | ❌ | ❌ | ✅ | ✅ |
| Users | ❌ | ❌ | ✅ | ✅ |
| Roles | ❌ | ❌ | ❌ | ✅ |
| Audit Logs | ❌ | ❌ | ❌ | ✅ |
| Settings | ❌ | ❌ | ✅ | ✅ |

---

## Tài liệu liên quan

- [SYSTEM_ARCHITECTURE.md](./SYSTEM_ARCHITECTURE.md) — Kiến trúc
- [API_SPEC.md](./API_SPEC.md) — API endpoints tương ứng
- [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) — UI components & tokens
- [SECURITY_GUIDELINES.md](./SECURITY_GUIDELINES.md) — RBAC chi tiết
