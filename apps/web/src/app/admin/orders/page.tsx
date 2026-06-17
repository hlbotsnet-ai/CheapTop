'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Table } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { formatCurrency, formatUSD, formatDateTime, statusColor } from '@/lib/utils';
import type { Order } from '@/types';

export default function OrdersPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery<{ data: Order[]; total: number }>({
    queryKey: ['orders', search, page],
    queryFn: () => {
      const params = new URLSearchParams({ limit: '20', page: String(page) });
      if (search) params.set('search', search);
      return api.get(`/api/v1/orders?${params}`);
    },
  });

  const orders = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / 20);

  const columns = [
    {
      key: 'id',
      header: 'Mã đơn',
      render: (r: Order) => <span className="font-mono text-xs text-slate-500">{r.id.slice(0, 8)}...</span>,
    },
    {
      key: 'total',
      header: 'Tổng tiền',
      render: (r: Order) => (
        <span className="font-medium">
          {r.conversation_id
            ? formatUSD(Number(r.payment?.amount_usd ?? r.total))
            : formatCurrency(Number(r.total))}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (r: Order) => <Badge label={r.status} className={statusColor(r.status)} />,
    },
    {
      key: 'created_at',
      header: 'Ngày tạo',
      render: (r: Order) => <span className="text-slate-500">{formatDateTime(r.created_at)}</span>,
    },
  ];

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-slate-900">Đơn hàng</h1>
      <div className="max-w-xs">
        <Input
          placeholder="Tìm theo mã đơn..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        />
      </div>
      <Table columns={columns as never[]} data={orders as never[]} loading={isLoading} emptyMessage="Chưa có đơn hàng nào" />
      {totalPages > 1 && (
        <div className="flex items-center gap-2 text-sm">
          <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40">← Trước</button>
          <span className="text-slate-500">{page} / {totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40">Sau →</button>
        </div>
      )}
    </div>
  );
}
