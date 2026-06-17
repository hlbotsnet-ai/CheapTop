# Plan: Live Support Chat — Đẳng cấp tối thượng

## Tổng quan kiến trúc

```
User (browser)  ──WebSocket──▶  NestJS ChatGateway  ──pub/sub──▶  Redis
                                        │
                               SupportConversation
                               SupportMessage (Prisma)
                                        │
                               Admin (browser)  ─── React Query + Socket.io
```

**Stack realtime**: Socket.io (`@nestjs/websockets` + `@nestjs/platform-socket.io` + `socket.io-client`)  
**AI**: Claude (`@anthropic-ai/sdk` đã có) → gợi ý trả lời cho agent  
**Adapter**: `@socket.io/redis-adapter` + ioredis (đã có) → scale multi-instance  
**Notification**: Badge unread + âm thanh + email fallback nếu user offline  

---

## Phase 1 — Database Models & Migration

**File**: `apps/api/prisma/schema.prisma`

### Models mới

```prisma
model SupportConversation {
  id          String   @id @default(uuid())
  user_id     String?                          // null = khách vãng lai
  guest_name  String?
  guest_email String?
  subject     String?
  status      String   @default("open")        // open | pending | resolved | closed
  priority    String   @default("normal")      // low | normal | high | urgent
  assigned_to String?                          // admin user id
  last_message_at DateTime?
  created_at  DateTime @default(now())
  updated_at  DateTime @updatedAt

  user     User?              @relation(fields: [user_id], references: [id])
  messages SupportMessage[]

  @@index([user_id])
  @@index([status])
  @@index([assigned_to])
  @@map("support_conversations")
}

model SupportMessage {
  id              String   @id @default(uuid())
  conversation_id String
  sender_id       String?                      // null = system / AI
  sender_role     String                       // "user" | "agent" | "system" | "ai"
  content         String
  attachments     Json?                        // [{url, name, size, type}]
  is_read         Boolean  @default(false)
  read_at         DateTime?
  created_at      DateTime @default(now())

  conversation SupportConversation @relation(fields: [conversation_id], references: [id], onDelete: Cascade)

  @@index([conversation_id])
  @@index([sender_id])
  @@map("support_messages")
}
```

**Việc làm**:
1. Thêm 2 models vào schema
2. `npx prisma migrate dev --name add_chat`
3. `npx prisma generate`

---

## Phase 2 — Backend: REST API + WebSocket Gateway

### 2a. Install packages

```bash
cd apps/api
npm install @nestjs/websockets @nestjs/platform-socket.io socket.io @socket.io/redis-adapter
```

### 2b. DTOs — `apps/api/src/support/dto/chat.dto.ts`

```typescript
export class CreateConversationDto {
  @IsOptional() @IsString() subject?: string;
  @IsOptional() @IsString() guest_name?: string;
  @IsOptional() @IsEmail()  guest_email?: string;
}

export class SendMessageDto {
  @IsString() @MinLength(1) content: string;
  @IsOptional() attachments?: { url: string; name: string; size: number; type: string }[];
}

export class UpdateConversationDto {
  @IsOptional() @IsIn(['open','pending','resolved','closed']) status?: string;
  @IsOptional() @IsIn(['low','normal','high','urgent'])       priority?: string;
  @IsOptional() @IsString() assigned_to?: string;
}
```

### 2c. REST endpoints — `support.controller.ts` (thêm vào)

| Method | Path | Auth | Mô tả |
|--------|------|------|-------|
| `POST` | `/api/v1/support/conversations` | Optional JWT | User/khách mở conversation |
| `GET`  | `/api/v1/support/conversations` | Admin | Danh sách conversations (filter status, assigned) |
| `GET`  | `/api/v1/support/conversations/me` | JWT | Conversations của user hiện tại |
| `GET`  | `/api/v1/support/conversations/:id` | JWT or Admin | Chi tiết + messages |
| `PATCH`| `/api/v1/support/conversations/:id` | Admin | Đổi status/priority/assignee |
| `GET`  | `/api/v1/support/conversations/:id/messages` | JWT or Admin | Lịch sử messages (paginate) |
| `POST` | `/api/v1/support/conversations/:id/messages` | JWT or Admin | Gửi message (REST fallback) |
| `PATCH`| `/api/v1/support/conversations/:id/read` | Admin | Mark as read |
| `GET`  | `/api/v1/support/stats` | Admin | Số lượng open/pending/resolved |

### 2d. ChatGateway — `apps/api/src/support/chat.gateway.ts`

```typescript
@WebSocketGateway({ cors: true, namespace: '/chat' })
export class ChatGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
```

**Events server → client:**

| Event | Payload | Mô tả |
|-------|---------|-------|
| `message:new` | `SupportMessage` | Tin nhắn mới |
| `message:read` | `{ conversation_id, read_at }` | Đã đọc |
| `typing:start` | `{ conversation_id, sender_role }` | Đang gõ |
| `typing:stop` | `{ conversation_id }` | Ngừng gõ |
| `conversation:updated` | `{ id, status, assigned_to }` | Status đổi |
| `conversation:new` | `SupportConversation` | Admin nhận conversation mới |
| `agent:online` | `{ conversation_id }` | Agent vào room |
| `agent:offline` | `{ conversation_id }` | Agent rời |
| `ai:suggestion` | `{ conversation_id, suggestion }` | AI gợi ý reply |

**Events client → server:**

| Event | Payload | Mô tả |
|-------|---------|-------|
| `join` | `{ conversation_id }` | Vào room |
| `message:send` | `SendMessageDto` | Gửi tin |
| `typing:start` | `{ conversation_id }` | Bắt đầu gõ |
| `typing:stop` | `{ conversation_id }` | Ngừng gõ |
| `message:read` | `{ conversation_id }` | Đánh dấu đã đọc |

**Logic quan trọng trong Gateway:**
- Xác thực JWT từ `socket.handshake.auth.token` → attach user vào socket
- Khách vãng lai dùng `socket.id` làm identity tạm
- Mỗi conversation là 1 socket.io room: `conversation:{id}`
- Admin tự động join room `admin` → nhận `conversation:new`
- Khi user gửi message → emit `ai:suggestion` async cho agent (gọi Claude)
- Khi conversation tạo mới → gửi email thông báo nếu không có agent online

### 2e. AI suggestion — `apps/api/src/support/chat-ai.service.ts`

```typescript
async suggestReply(conversationHistory: SupportMessage[]): Promise<string> {
  // Gọi Anthropic API với system prompt "bạn là agent hỗ trợ CheapTop..."
  // Trả về gợi ý reply ngắn gọn, chuyên nghiệp bằng ngôn ngữ của user
}
```

---

## Phase 3 — Admin Chat UI

**File**: `apps/web/src/app/admin/support/page.tsx` (rewrite hoàn toàn)

### Layout 3 cột

```
┌──────────────────┬────────────────────────┬─────────────────┐
│  Conversation    │   Chat Messages         │  User Info      │
│  List            │                         │  Panel          │
│                  │                         │                 │
│  [filter tabs]   │  [message bubbles]      │  Avatar         │
│  open (12)       │                         │  Email          │
│  pending (3)     │                         │  Joined         │
│  resolved        │                         │  Orders         │
│                  │                         │                 │
│  [conv cards]    │  [typing indicator]     │  [Quick tags]   │
│                  │  [input + send]         │  [AI suggest]   │
└──────────────────┴────────────────────────┴─────────────────┘
```

### Components

**`ConversationList`** — panel trái:
- Filter tabs: All / Open / Pending / Resolved với badge count
- Mỗi card: avatar user, tên, preview tin cuối, thời gian, badge status màu, dot unread
- Real-time: conversation mới nổi lên đầu danh sách (socket `conversation:new`)
- Search theo tên/email

**`ChatWindow`** — panel giữa:
- Header: tên user, status badge, nút đổi status dropdown, nút assign
- Message bubbles: agent (phải, brand gradient), user (trái, glass)
- Timestamp theo nhóm ngày
- `TypingIndicator`: 3 chấm bounce animation khi user đang gõ
- Read receipt: tick xanh khi agent đã đọc
- File attachment preview (image thumbnail / file icon)
- Input: textarea tự mở rộng + nút upload + emoji picker đơn giản + nút Send
- Phím `Enter` gửi, `Shift+Enter` xuống dòng

**`AiSuggestionBar`** — hiện phía trên input khi có suggestion:
- Glass card với text gợi ý + nút "Dùng" (auto-fill input) + nút dismiss
- Shimmer loading animation khi AI đang xử lý

**`UserInfoPanel`** — panel phải:
- Avatar + tên + email + badge VIP/thường
- Thống kê: số đơn hàng, tổng chi tiêu, ngày đăng ký
- Lịch sử conversations gần nhất
- Quick actions: Xem đơn hàng, Cấp coupon

---

## Phase 4 — User Chat Widget (Public Site)

### Floating Chat Bubble

File mới: `apps/web/src/components/public/SupportChat.tsx`

```
                              ┌──────────────────────────┐
                              │  💬 CheapTop Support     │ ×
                              │  ─────────────────────── │
                              │  Xin chào! Chúng tôi     │
                              │  luôn sẵn sàng hỗ trợ.  │
                              │                           │
                              │  [tin nhắn của user]  ◀  │
                              │  ▶ [agent reply]          │
                              │                           │
                              │  • • •  (typing)          │
                              │  ─────────────────────── │
                              │  [Nhập tin nhắn...] [➤]  │
                              └──────────────────────────┘
                                                    [💬] ← nút trigger
```

**Behavior**:
- Bubble mặc định ở góc phải dưới, `animate-glow-pulse` khi có tin mới
- Click mở chat window với slide-up animation
- Lần đầu mở → form nhỏ: "Tên" + "Email" (optional nếu đã login)
- Sau khi submit form → tạo conversation → bắt đầu chat
- Persist `conversation_id` vào `localStorage` → reload không mất history
- Khi agent reply → notification âm thanh nhẹ + badge số trên bubble
- Auto-message khi mở: "Xin chào [tên]! Chúng tôi sẽ phản hồi trong vài phút."

**File**: `apps/web/src/hooks/useSupportChat.ts`
- Hook quản lý socket connection, message list, typing state
- `connect(token?)` → join conversation room
- `sendMessage(content)`, `startTyping()`, `stopTyping()`
- Auto-reconnect với exponential backoff

**Thêm vào layout**: `apps/web/src/app/layout.tsx` render `<SupportChat />` (chỉ trên public pages, không trên `/admin`)

---

## Phase 5 — Polish & Production Quality

### 5a. Notification

- **Âm thanh**: file `public/sounds/message.mp3` (nhẹ, không gây khó chịu)
- **Browser notification**: xin quyền `Notification.requestPermission()` khi user mở chat
- **Email fallback**: nếu không có agent online sau 60s → MailModule gửi email tóm tắt conversation cho team support

### 5b. Admin unread badge

- Sidebar item "Hỗ trợ" hiện badge đỏ số conversations chưa đọc
- Real-time update qua socket

### 5c. Offline mode

- Khi user gửi message nhưng không có agent online:
  - System message: "Hiện tại không có agent. Chúng tôi sẽ trả lời qua email của bạn."
  - AI tự động reply tạm thời (optional toggle trong settings)

### 5d. File upload

- Reuse `/api/v1/media/upload` đã có
- Frontend: drag & drop vào chat input, preview trước khi gửi

---

## Thứ tự triển khai

```
Phase 1  →  Phase 2a,b,c  →  Phase 2d,e  →  Phase 3  →  Phase 4  →  Phase 5
(DB)          (packages +        (Gateway        (Admin       (Widget      (Polish)
              DTOs + REST)        + AI)            UI)          UI)
```

Mỗi phase độc lập, test được riêng:
- Sau Phase 2c: test REST API bằng curl
- Sau Phase 2d: test WebSocket bằng Postman WebSocket client
- Sau Phase 3: admin chat hoạt động hoàn chỉnh
- Sau Phase 4: user có thể mở widget và chat

---

## Estimated effort

| Phase | Files chạm | Độ phức tạp |
|-------|-----------|-------------|
| 1 — DB | schema.prisma (1) | Thấp |
| 2a — Packages | package.json (2) | Thấp |
| 2b,c — REST | support.controller.ts, service.ts, dto/ | Trung bình |
| 2d — Gateway | chat.gateway.ts (mới) | Cao |
| 2e — AI | chat-ai.service.ts (mới) | Trung bình |
| 3 — Admin UI | admin/support/page.tsx (rewrite) | Cao |
| 4 — Widget | SupportChat.tsx, useSupportChat.ts (mới) | Cao |
| 5 — Polish | layout.tsx, Sidebar.tsx, sounds/ | Thấp |

---

## Ghi chú kỹ thuật

- Socket.io namespace `/chat` để tách biệt với future namespaces
- JWT auth trong socket handshake: `io('/chat', { auth: { token: localStorage.getItem('access_token') } })`
- Redis adapter tự động khi `REDIS_URL` env có → scale horizontal
- Không có Redis → fallback in-memory (dev OK, prod nên có Redis)
- Message content sanitize với `dompurify` phía frontend trước khi render
- Typing debounce 500ms để không spam socket events
