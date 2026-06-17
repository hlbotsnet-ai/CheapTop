'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Table } from '@/components/ui/Table';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { formatDateTime } from '@/lib/utils';
import { Star, Search } from 'lucide-react';
import type { PointTransaction } from '@/types';

export default function LoyaltyPage() {
  const [userId, setUserId] = useState('');
  const [searchId, setSearchId] = useState('');

  const { data: balance } = useQuery<{ user_id: string; balance: number }>({
    queryKey: ['loyalty-balance', searchId],
    queryFn: () => api.get(`/api/v1/loyalty/balance/${searchId}`),
    enabled: !!searchId,
  });

  const { data: transactions, isLoading } = useQuery<PointTransaction[]>({
    queryKey: ['loyalty-transactions', searchId],
    queryFn: () => api.get(`/api/v1/loyalty/transactions/${searchId}`),
    enabled: !!searchId,
  });

  const txCols = [
    { key: 'type', header: 'Loại', render: (r: PointTransaction) => <code className="text-xs bg-slate-100 px-2 py-0.5 rounded">{r.type}</code> },
    {
      key: 'amount', header: 'Điểm', render: (r: PointTransaction) => (
        <span className={`font-semibold ${r.amount > 0 ? 'text-green-600' : 'text-red-600'}`}>
          {r.amount > 0 ? '+' : ''}{r.amount}
        </span>
      ),
    },
    { key: 'description', header: 'Mô tả', render: (r: PointTransaction) => <span className="text-slate-500">{r.description || '—'}</span> },
    { key: 'created_at', header: 'Thời gian', render: (r: PointTransaction) => <span className="text-slate-500">{formatDateTime(r.created_at)}</span> },
  ];

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-slate-900">Điểm thưởng (Loyalty)</h1>

      <Card>
        <p className="text-sm font-medium text-slate-700 mb-2">Tra cứu theo User ID</p>
        <div className="flex gap-2">
          <Input
            placeholder="Nhập User ID..."
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            className="max-w-xs"
          />
          <Button variant="outline" onClick={() => setSearchId(userId)} disabled={!userId}>
            <Search size={14} /> Tra cứu
          </Button>
        </div>
      </Card>

      {searchId && balance && (
        <Card className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500">
            <Star size={22} className="text-white" />
          </div>
          <div>
            <p className="text-sm text-slate-500">Số điểm hiện tại</p>
            <p className="text-3xl font-bold text-slate-900">{balance.balance.toLocaleString('vi-VN')}</p>
          </div>
          <div className="ml-auto">
            <p className="text-xs text-slate-400 font-mono">{balance.user_id}</p>
          </div>
        </Card>
      )}

      {searchId && (
        <Table
          columns={txCols as never[]}
          data={(transactions ?? []) as never[]}
          loading={isLoading}
          emptyMessage="Chưa có giao dịch điểm nào"
        />
      )}

      {!searchId && (
        <div className="flex flex-col items-center justify-center py-20 text-center text-slate-400">
          <Star size={40} className="mb-3 text-slate-200" />
          <p>Nhập User ID để xem lịch sử điểm thưởng</p>
        </div>
      )}
    </div>
  );
}
