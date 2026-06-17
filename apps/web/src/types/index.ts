export interface User {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string;
  is_active: boolean;
  totp_enabled: boolean;
  created_at: string;
  updated_at: string;
  roles?: { role: Role }[];
}

export interface Role {
  id: string;
  name: string;
  slug: string;
}

export interface Page {
  id: string;
  title: string;
  slug: string;
  status: 'draft' | 'published' | 'archived';
  content?: unknown;
  created_at: string;
  updated_at: string;
  deleted_at?: string;
}

export interface Post {
  id: string;
  title: string;
  slug: string;
  excerpt?: string;
  content?: string;
  cover_image?: string;
  status: 'draft' | 'published' | 'archived';
  published_at?: string;
  created_at: string;
  updated_at: string;
}

export interface MediaFile {
  id: string;
  filename: string;
  original_name: string;
  mime_type: string;
  size: number;
  url: string;
  folder_id?: string;
  created_at: string;
}

export interface Menu {
  id: string;
  name: string;
  location: string;
  items?: MenuItem[];
  created_at: string;
  updated_at: string;
}

export interface MenuItem {
  id: string;
  label: string;
  url: string;
  target?: string;
  position: number;
  parent_id?: string;
  children?: MenuItem[];
}

export interface Banner {
  id: string;
  title: string;
  image_url: string;
  link_url?: string;
  position: string;
  is_active: boolean;
  order: number;
  starts_at?: string;
  ends_at?: string;
  created_at: string;
}

export interface Game {
  id: string;
  name: string;
  slug: string;
  description?: string;
  thumbnail_url?: string;
  category_id?: string;
  platform?: string;
  publisher?: string;
  genre?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  category?: { id: string; name: string; slug: string };
}

export interface Payment {
  id: string;
  provider: string;
  amount: number | string;
  currency: string;
  amount_usd?: number | string;
  status: string;
  qr_image_url?: string;
  crypto_address?: string;
  payment_proof_url?: string;
  paid_at?: string;
  created_at: string;
}

export interface Order {
  id: string;
  user_id?: string;
  conversation_id?: string;
  status: 'pending' | 'paid' | 'processing' | 'completed' | 'cancelled' | 'refunded';
  subtotal: number | string;
  total: number | string;
  discount_amount?: number | string;
  coupon_code?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
  payment?: Payment;
}

export interface OrderItem {
  id: string;
  order_id: string;
  name: string;
  quantity: number;
  unit_price: number | string;
  total: number | string;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percent' | 'fixed';
  value: number | string;
  min_order_total?: number | string;
  usage_count: number;
  usage_limit?: number;
  is_active: boolean;
  starts_at?: string;
  expires_at?: string;
  created_at: string;
}

export interface PointTransaction {
  id: string;
  user_id: string;
  amount: number;
  type: string;
  description?: string;
  reference_id?: string;
  created_at: string;
}


export interface AnalyticsSummary {
  total_events: number;
  unique_pages: number;
  unique_sessions: number;
  total_revenue: number;
  events_by_type: { type: string; count: number }[];
  top_pages: { page: string; count: number }[];
  daily_pageviews: { date: string; count: number }[];
}

export interface AuditLog {
  id: string;
  user_id?: string;
  action: string;
  resource: string;
  resource_id?: string;
  ip_address?: string;
  user_agent?: string;
  metadata?: unknown;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body?: string;
  data?: unknown;
  read_at?: string;
  created_at: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}
