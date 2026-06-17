'use client';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Table } from '@/components/ui/Table';
import { formatCurrency, formatUSD, formatDateTime, statusColor } from '@/lib/utils';
import {
  ShoppingCart, Users, Gamepad2, BarChart2,
  TrendingUp, Package, ArrowUpRight,
} from 'lucide-react';
import type { Order, AnalyticsSummary } from '@/types';
import Link from 'next/link';

function StatCard({
  label, value, icon: Icon, color, href,
}: {
  label: string; value: string | number; icon: React.ElementType; color: string; href: string;
}) {
  return (
    <Link href={href}>
      <Card className="flex items-center gap-4 hover:shadow-md transition-shadow cursor-pointer">
        <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${color}`}>
          <Icon size={22} className="text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm text-slate-500">{label}</p>
          <p className="text-2xl font-bold text-slate-900 mt-0.5">{value}</p>
        </div>
        <ArrowUpRight size={16} className="text-slate-400 shrink-0" />
      </Card>
    </Link>
  );
}

export default function DashboardPage() {
  const { data: summary } = useQuery<AnalyticsSummary>({
    queryKey: ['analytics-summary'],
    queryFn: () => api.get('/api/v1/analytics/summary'),
  });

  const { data: orders, isLoading: ordersLoading } = useQuery<{ data: Order[]; total: number }>({
    queryKey: ['orders-recent'],
    queryFn: () => api.get('/api/v1/orders?limit=5&page=1'),
  });

  const { data: users } = useQuery<{ total: number }>({
    queryKey: ['users-count'],
    queryFn: () => api.get('/api/v1/users?limit=1'),
  });

  const { data: games } = useQuery<{ total: number }>({
    queryKey: ['games-count'],
    queryFn: () => api.get('/api/v1/games?limit=1'),
  });

  const orderCols = [
    { key: 'id', header: 'Mã đơn', render: (row: Order) => <span className="font-mono text-xs text-slate-500">{row.id.slice(0, 8)}...</span> },
    {
      key: 'total', header: 'Tổng tiền', render: (row: Order) => (
        <span className="font-medium">
          {row.conversation_id
            ? formatUSD(Number(row.payment?.amount_usd ?? row.total))
            : formatCurrency(Number(row.total))}
        </span>
      ),
    },
    { key: 'status', header: 'Trạng thái', render: (row: Order) => <Badge label={row.status} className={statusColor(row.status)} /> },
    { key: 'created_at', header: 'Ngày tạo', render: (row: Order) => <span className="text-slate-500">{formatDateTime(row.created_at)}</span> },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">Tổng quan hệ thống CheapTop</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Tổng đơn hàng"
          value={orders?.total ?? 0}
          icon={ShoppingCart}
          color="bg-indigo-600"
          href="/admin/orders"
        />
        <StatCard
          label="Người dùng"
          value={users?.total ?? 0}
          icon={Users}
          color="bg-violet-600"
          href="/admin/users"
        />
        <StatCard
          label="Games"
          value={games?.total ?? 0}
          icon={Gamepad2}
          color="bg-emerald-600"
          href="/admin/games"
        />
        <StatCard
          label="Lượt xem"
          value={summary?.total_events ?? 0}
          icon={BarChart2}
          color="bg-amber-500"
          href="/admin/analytics"
        />
        <StatCard
          label="Doanh thu (USD)"
          value={formatUSD(summary?.total_revenue ?? 0)}
          icon={TrendingUp}
          color="bg-rose-500"
          href="/admin/analytics"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Recent orders */}
        <div className="xl:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold text-slate-800 flex items-center gap-2">
              <Package size={16} /> Đơn hàng gần đây
            </h2>
            <Link href="/admin/orders" className="text-xs text-indigo-600 hover:underline">
              Xem tất cả →
            </Link>
          </div>
          <Table
            columns={orderCols as never[]}
            data={(orders?.data ?? []) as never[]}
            loading={ordersLoading}
            emptyMessage="Chưa có đơn hàng nào"
          />
        </div>

        {/* Top pages */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold text-slate-800 flex items-center gap-2">
              <TrendingUp size={16} /> Trang phổ biến
            </h2>
            <Link href="/admin/analytics" className="text-xs text-indigo-600 hover:underline">
              Chi tiết →
            </Link>
          </div>
          <Card padding={false}>
            <ul className="divide-y divide-slate-100">
              {summary?.top_pages?.slice(0, 7).map((p) => (
                <li key={p.page} className="flex items-center justify-between px-4 py-3">
                  <span className="truncate text-sm text-slate-700 max-w-[70%]">{p.page || '/'}</span>
                  <span className="text-sm font-semibold text-indigo-600">{p.count}</span>
                </li>
              )) ?? (
                <li className="px-4 py-8 text-center text-sm text-slate-400">Chưa có dữ liệu</li>
              )}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
