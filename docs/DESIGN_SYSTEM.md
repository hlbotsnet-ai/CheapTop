# DESIGN SYSTEM

> Game Top-Up Platform — Hệ thống thiết kế chuẩn  
> Framework: React + TypeScript · CSS: Tailwind CSS / CSS Variables

---

## 1. Color Tokens

### Brand Colors
| Token | Hex | Dùng cho |
|-------|-----|----------|
| `--color-primary-50` | `#EFF6FF` | Background nhạt |
| `--color-primary-100` | `#DBEAFE` | Hover background |
| `--color-primary-200` | `#BFDBFE` | Border nhạt |
| `--color-primary-500` | `#3B82F6` | Primary default |
| `--color-primary-600` | `#2563EB` | Primary hover |
| `--color-primary-700` | `#1D4ED8` | Primary active |
| `--color-primary-900` | `#1E3A8A` | Primary dark |

### Neutral / Gray Scale
| Token | Hex | Dùng cho |
|-------|-----|----------|
| `--color-neutral-0` | `#FFFFFF` | White |
| `--color-neutral-50` | `#F9FAFB` | Page background |
| `--color-neutral-100` | `#F3F4F6` | Card background |
| `--color-neutral-200` | `#E5E7EB` | Border |
| `--color-neutral-400` | `#9CA3AF` | Placeholder |
| `--color-neutral-500` | `#6B7280` | Muted text |
| `--color-neutral-700` | `#374151` | Secondary text |
| `--color-neutral-900` | `#111827` | Primary text |

### Semantic Colors
| Token | Hex | Dùng cho |
|-------|-----|----------|
| `--color-success-50` | `#F0FDF4` | Success background |
| `--color-success-500` | `#22C55E` | Success default |
| `--color-success-700` | `#15803D` | Success dark |
| `--color-warning-50` | `#FFFBEB` | Warning background |
| `--color-warning-500` | `#F59E0B` | Warning default |
| `--color-warning-700` | `#B45309` | Warning dark |
| `--color-error-50` | `#FEF2F2` | Error background |
| `--color-error-500` | `#EF4444` | Error default |
| `--color-error-700` | `#B91C1C` | Error dark |
| `--color-info-50` | `#F0F9FF` | Info background |
| `--color-info-500` | `#0EA5E9` | Info default |
| `--color-info-700` | `#0369A1` | Info dark |

### Dark Mode Overrides
| Token (Dark) | Value |
|-------------|-------|
| `--color-bg-page` | `#0F172A` |
| `--color-bg-surface` | `#1E293B` |
| `--color-bg-overlay` | `#334155` |
| `--color-text-primary` | `#F1F5F9` |
| `--color-text-secondary` | `#94A3B8` |
| `--color-border` | `#334155` |

---

## 2. Typography

### Font Family
```css
--font-sans: 'Inter', 'Be Vietnam Pro', system-ui, sans-serif;
--font-mono: 'JetBrains Mono', 'Fira Code', monospace;
```

### Type Scale
| Token | Size | Line Height | Weight | Dùng cho |
|-------|------|-------------|--------|----------|
| `heading-xl` | 36px / 2.25rem | 1.2 | 700 | Hero titles, page headers |
| `heading-l` | 28px / 1.75rem | 1.3 | 700 | Section titles |
| `heading-m` | 22px / 1.375rem | 1.4 | 600 | Card titles, modal headers |
| `heading-s` | 18px / 1.125rem | 1.4 | 600 | Sub-sections |
| `heading-xs` | 14px / 0.875rem | 1.4 | 600 | Labels, small headings |
| `body-lg` | 18px / 1.125rem | 1.6 | 400 | Large body text |
| `body` | 16px / 1rem | 1.6 | 400 | Default body text |
| `body-sm` | 14px / 0.875rem | 1.5 | 400 | Secondary text |
| `caption` | 12px / 0.75rem | 1.4 | 400 | Captions, helper text |
| `overline` | 11px / 0.6875rem | 1.4 | 500 | Labels uppercase |

---

## 3. Spacing Scale

Đơn vị cơ sở: `4px`

| Token | Value | Pixel |
|-------|-------|-------|
| `spacing-0` | 0 | 0px |
| `spacing-1` | 0.25rem | 4px |
| `spacing-2` | 0.5rem | 8px |
| `spacing-3` | 0.75rem | 12px |
| `spacing-4` | 1rem | 16px |
| `spacing-5` | 1.25rem | 20px |
| `spacing-6` | 1.5rem | 24px |
| `spacing-8` | 2rem | 32px |
| `spacing-10` | 2.5rem | 40px |
| `spacing-12` | 3rem | 48px |
| `spacing-16` | 4rem | 64px |
| `spacing-20` | 5rem | 80px |
| `spacing-24` | 6rem | 96px |

---

## 4. Border Radius

| Token | Value | Dùng cho |
|-------|-------|----------|
| `radius-sm` | 4px | Badge, tag, input |
| `radius-md` | 8px | Card, button |
| `radius-lg` | 12px | Modal, drawer |
| `radius-xl` | 16px | Panel, tooltip |
| `radius-full` | 9999px | Avatar, pill badge |

---

## 5. Shadow

| Token | CSS Value | Dùng cho |
|-------|-----------|----------|
| `shadow-sm` | `0 1px 2px rgba(0,0,0,0.05)` | Input, subtle card |
| `shadow-md` | `0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -1px rgba(0,0,0,0.06)` | Card, dropdown |
| `shadow-lg` | `0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -2px rgba(0,0,0,0.05)` | Modal, popover |
| `shadow-xl` | `0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04)` | Sidebar, floating |

---

## 6. Button

### Variants & States

| State | Primary | Secondary | Ghost | Danger |
|-------|---------|-----------|-------|--------|
| **Default** | bg-primary-500 text-white | bg-white border-neutral-200 text-neutral-700 | bg-transparent text-primary-500 | bg-error-500 text-white |
| **Hover** | bg-primary-600 | bg-neutral-50 border-neutral-300 | bg-primary-50 | bg-error-600 |
| **Active** | bg-primary-700 | bg-neutral-100 | bg-primary-100 | bg-error-700 |
| **Disabled** | opacity-40 cursor-not-allowed | opacity-40 cursor-not-allowed | opacity-40 cursor-not-allowed | opacity-40 cursor-not-allowed |
| **Loading** | spinner + text dimmed | spinner + text dimmed | spinner + text dimmed | spinner + text dimmed |

### Sizes
| Size | Height | Padding H | Font Size |
|------|--------|-----------|-----------|
| `sm` | 32px | 12px | 13px |
| `md` | 40px | 16px | 14px |
| `lg` | 48px | 20px | 16px |
| `xl` | 56px | 24px | 18px |

```tsx
// Usage example
<Button variant="primary" size="md" loading={isLoading}>
  Lưu thay đổi
</Button>
```

---

## 7. Form Components

### Input
| State | Border | Background | Text |
|-------|--------|------------|------|
| Default | `neutral-200` | `white` | `neutral-900` |
| Focus | `primary-500` (ring 2px) | `white` | `neutral-900` |
| Error | `error-500` | `error-50` | `neutral-900` |
| Disabled | `neutral-200` | `neutral-50` | `neutral-400` |
| Read-only | `neutral-200` | `neutral-50` | `neutral-700` |

```tsx
// Structure
<FormField label="Email" error="Email không hợp lệ" required>
  <Input
    type="email"
    placeholder="admin@cheaptop.vn"
    state="error"
  />
  <HelperText>Nhập email đăng nhập của bạn</HelperText>
</FormField>
```

### Select
- Same states as Input
- Dropdown với search filter khi nhiều hơn 8 options
- Multi-select hỗ trợ checkbox trong dropdown

### Textarea
- Auto-resize theo nội dung (min 3 rows)
- Character count indicator khi có maxLength

### Checkbox & Radio
| State | Style |
|-------|-------|
| Unchecked | `border-neutral-300` |
| Checked | `bg-primary-500 border-primary-500` checkmark white |
| Indeterminate | `bg-primary-500 border-primary-500` dash white |
| Disabled | `opacity-40` |

### Toggle / Switch
- Track: `neutral-200` (off) → `primary-500` (on)
- Thumb: white circle
- Transition: 200ms ease

---

## 8. Badge / Tag

| Variant | Background | Text |
|---------|------------|------|
| `default` | `neutral-100` | `neutral-700` |
| `primary` | `primary-100` | `primary-700` |
| `success` | `success-50` | `success-700` |
| `warning` | `warning-50` | `warning-700` |
| `error` | `error-50` | `error-700` |
| `info` | `info-50` | `info-700` |

---

## 9. Alert / Toast

| Type | Icon | Border Left | Background |
|------|------|-------------|------------|
| Success | ✅ | `success-500` | `success-50` |
| Warning | ⚠️ | `warning-500` | `warning-50` |
| Error | ❌ | `error-500` | `error-50` |
| Info | ℹ️ | `info-500` | `info-50` |

Toast: xuất hiện góc trên phải, auto-dismiss sau 4 giây, có thể dismiss bằng ×.

---

## 10. Card

```
┌────────────────────────────────────────┐
│  [Image / Icon area]                   │  ← optional
├────────────────────────────────────────┤
│  Card Title                            │  heading-m
│  Description text...                   │  body-sm neutral-500
│                                        │
│  [Action Button]  [Secondary]          │  footer
└────────────────────────────────────────┘
```

- Border: `neutral-200`, radius: `radius-lg`
- Shadow: `shadow-md`
- Hover: `shadow-lg`, border: `primary-200`

---

## 11. Table

| Element | Style |
|---------|-------|
| Header row | `bg-neutral-50 text-neutral-500 text-xs uppercase` |
| Body row | `bg-white text-neutral-900 body-sm` |
| Row hover | `bg-primary-50` |
| Row selected | `bg-primary-100` |
| Border | `border-b border-neutral-200` |
| Striped (alt) | odd rows `bg-neutral-50` |

---

## 12. Modal / Dialog

- Overlay: `bg-black/50` backdrop-blur
- Container: `bg-white radius-xl shadow-xl`
- Sizes: `sm (480px)` · `md (640px)` · `lg (800px)` · `xl (1024px)` · `full`
- Escape key và click overlay để đóng (configurable)

---

## 13. Responsive Breakpoints

| Breakpoint | Min Width | Dùng cho |
|------------|-----------|----------|
| `xs` | 0px | Mobile portrait |
| `sm` | 640px | Mobile landscape |
| `md` | 768px | Tablet |
| `lg` | 1024px | Desktop |
| `xl` | 1280px | Large desktop |
| `2xl` | 1536px | Wide screen |

---

## 14. Icons

- Library: **Heroicons** (v2) — primary
- Library: **Lucide React** — secondary/game icons
- Size mặc định: 20px
- Khi inline với text: `vertical-align: middle`
- Custom game category icons: SVG sprite

---

## 15. Motion / Animation

| Token | Duration | Easing | Dùng cho |
|-------|----------|--------|----------|
| `motion-fast` | 150ms | ease-out | Hover, focus |
| `motion-normal` | 200ms | ease-in-out | Toggle, dropdown |
| `motion-slow` | 300ms | ease-in-out | Modal, slide-in |
| `motion-slower` | 500ms | ease-out | Page transition |

Lưu ý: Tôn trọng `prefers-reduced-motion` — tắt animation khi user cài đặt hệ điều hành giảm hiệu ứng.

---

## Tài liệu liên quan

- [ADMIN_UI_SPEC.md](./ADMIN_UI_SPEC.md) — Đặc tả màn hình sử dụng design system này
- [SYSTEM_ARCHITECTURE.md](./SYSTEM_ARCHITECTURE.md) — Frontend architecture
