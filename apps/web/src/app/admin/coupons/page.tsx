'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Table } from '@/components/ui/Table';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { formatDateTime } from '@/lib/utils';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import type { Coupon } from '@/types';

const TYPE_OPTIONS = [
  { value: 'percent', label: 'Phần trăm (%)' },
  { value: 'fixed', label: 'Số tiền cố định (VND)' },
];

function CouponForm({ item, onSuccess }: { item?: Coupon | null; onSuccess: () => void }) {
  const qc = useQueryClient();
  const { register, handleSubmit } = useForm({
    defaultValues: {
      code: item?.code ?? '',
      type: item?.type ?? 'percent',
      value: item ? Number(item.value) : 0,
      min_order_total: item ? Number(item.min_order_total ?? 0) : 0,
      usage_limit: item?.usage_limit ?? '',
      is_active: item?.is_active ?? true,
      expires_at: item?.expires_at ? item.expires_at.slice(0, 16) : '',
    },
  });

  const save = useMutation({
    mutationFn: (data: object) =>
      item ? api.put(`/api/v1/coupons/${item.id}`, data) : api.post('/api/v1/coupons', data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['coupons'] }); onSuccess(); },
  });

  return (
    <form onSubmit={handleSubmit((d) => save.mutate(d))} className="space-y-4">
      <Input label="Mã coupon" placeholder="SALE20" {...register('code')} />
      <div className="grid grid-cols-2 gap-3">
        <Select label="Loại" options={TYPE_OPTIONS} {...register('type')} />
        <Input label="Giá trị" type="number" {...register('value')} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Đơn tối thiểu (VND)" type="number" {...register('min_order_total')} />
        <Input label="Giới hạn sử dụng" type="number" placeholder="∞" {...register('usage_limit')} />
      </div>
      <Input label="Hết hạn" type="datetime-local" {...register('expires_at')} />
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" {...register('is_active')} className="rounded" /> Đang kích hoạt
      </label>
      {save.error && <p className="text-sm text-red-600">{(save.error as Error).message}</p>}
      <div className="flex justify-end">
        <Button type="submit" loading={save.isPending}>{item ? 'Cập nhật' : 'Tạo mã'}</Button>
      </div>
    </form>
  );
}

export default function CouponsPage() {
  const qc = useQueryClient();
  const [modal, setModal] = useState<{ open: boolean; item?: Coupon | null }>({ open: false });

  const { data, isLoading } = useQuery<Coupon[]>({
    queryKey: ['coupons'],
    queryFn: () => api.get('/api/v1/coupons?limit=50'),
  });

  const del = useMutation({
    mutationFn: (id: string) => api.delete(`/api/v1/coupons/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['coupons'] }),
  });

  const columns = [
    { key: 'code', header: 'Mã', render: (r: Coupon) => <code className="font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">{r.code}</code> },
    { key: 'type', header: 'Loại', render: (r: Coupon) => <span>{r.type === 'percent' ? `${Number(r.value)}%` : `${Number(r.value).toLocaleString('vi-VN')}đ`}</span> },
    { key: 'usage', header: 'Đã dùng', render: (r: Coupon) => <span className="text-slate-600">{r.usage_count}/{r.usage_limit ?? '∞'}</span> },
    { key: 'is_active', header: 'Trạng thái', render: (r: Coupon) => <Badge label={r.is_active ? 'active' : 'inactive'} className={r.is_active ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'} /> },
    { key: 'expires_at', header: 'Hết hạn', render: (r: Coupon) => <span className="text-slate-500">{r.expires_at ? formatDateTime(r.expires_at) : '—'}</span> },
    {
      key: 'actions', header: '', render: (r: Coupon) => (
        <div className="flex gap-1 justify-end">
          <button onClick={() => setModal({ open: true, item: r })} className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Xoá mã giảm giá?')) del.mutate(r.id); }} className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Mã giảm giá</h1>
        <Button onClick={() => setModal({ open: true, item: null })} size="sm"><Plus size={15} /> Thêm mã</Button>
      </div>
      <Table columns={columns as never[]} data={(data ?? []) as never[]} loading={isLoading} />
      <Modal isOpen={modal.open} onClose={() => setModal({ open: false })} title={modal.item ? 'Sửa mã giảm giá' : 'Tạo mã giảm giá'}>
        <CouponForm item={modal.item} onSuccess={() => setModal({ open: false })} />
      </Modal>
    </div>
  );
}
