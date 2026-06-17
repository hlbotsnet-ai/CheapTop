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
import { Plus, Pencil, Trash2, ToggleLeft, ToggleRight } from 'lucide-react';
import { useForm } from 'react-hook-form';
import type { Banner } from '@/types';

const POSITION_OPTIONS = [
  { value: 'home_hero', label: 'Trang chủ - Hero' },
  { value: 'home_mid', label: 'Trang chủ - Giữa trang' },
  { value: 'sidebar', label: 'Sidebar' },
  { value: 'games_top', label: 'Trang games - Top' },
];

function BannerForm({ item, onSuccess }: { item?: Banner | null; onSuccess: () => void }) {
  const qc = useQueryClient();
  const { register, handleSubmit } = useForm({
    defaultValues: {
      title: item?.title ?? '',
      image_url: item?.image_url ?? '',
      link_url: item?.link_url ?? '',
      position: item?.position ?? 'home_hero',
      order: item?.order ?? 0,
      is_active: item?.is_active ?? true,
    },
  });
  const save = useMutation({
    mutationFn: (data: object) =>
      item ? api.put(`/api/v1/banners/${item.id}`, data) : api.post('/api/v1/banners', data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['banners'] }); onSuccess(); },
  });
  return (
    <form onSubmit={handleSubmit((d) => save.mutate(d))} className="space-y-4">
      <Input label="Tiêu đề" placeholder="Banner khuyến mãi" {...register('title')} />
      <Input label="Ảnh (URL)" placeholder="https://..." {...register('image_url')} />
      <Input label="Link (URL)" placeholder="https://..." {...register('link_url')} />
      <div className="grid grid-cols-2 gap-3">
        <Select label="Vị trí" options={POSITION_OPTIONS} {...register('position')} />
        <Input label="Thứ tự" type="number" {...register('order', { valueAsNumber: true })} />
      </div>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" {...register('is_active')} className="rounded" /> Đang hiển thị
      </label>
      {save.error && <p className="text-sm text-red-600">{(save.error as Error).message}</p>}
      <div className="flex justify-end">
        <Button type="submit" loading={save.isPending}>{item ? 'Cập nhật' : 'Tạo banner'}</Button>
      </div>
    </form>
  );
}

export default function BannersPage() {
  const qc = useQueryClient();
  const [modal, setModal] = useState<{ open: boolean; item?: Banner | null }>({ open: false });

  const { data, isLoading } = useQuery<Banner[]>({
    queryKey: ['banners'],
    queryFn: () => api.get('/api/v1/banners'),
  });

  const del = useMutation({
    mutationFn: (id: string) => api.delete(`/api/v1/banners/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['banners'] }),
  });
  const toggle = useMutation({
    mutationFn: (b: Banner) => api.put(`/api/v1/banners/${b.id}`, { is_active: !b.is_active }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['banners'] }),
  });

  const columns = [
    { key: 'image_url', header: 'Ảnh', render: (r: Banner) => <img src={r.image_url} alt={r.title} className="h-12 w-24 rounded-lg object-cover bg-slate-100" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} /> },
    { key: 'title', header: 'Tiêu đề', render: (r: Banner) => <span className="font-medium text-slate-800">{r.title}</span> },
    { key: 'position', header: 'Vị trí', render: (r: Banner) => <Badge label={r.position} className="bg-slate-100 text-slate-600" /> },
    { key: 'order', header: 'Thứ tự', render: (r: Banner) => <span className="text-slate-500">{r.order}</span> },
    { key: 'is_active', header: 'Hiển thị', render: (r: Banner) => <button onClick={() => toggle.mutate(r)}>{r.is_active ? <ToggleRight size={22} className="text-indigo-600" /> : <ToggleLeft size={22} className="text-slate-300" />}</button> },
    {
      key: 'actions', header: '', render: (r: Banner) => (
        <div className="flex gap-1 justify-end">
          <button onClick={() => setModal({ open: true, item: r })} className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Xoá banner?')) del.mutate(r.id); }} className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Banners</h1>
        <Button onClick={() => setModal({ open: true, item: null })} size="sm"><Plus size={15} /> Thêm banner</Button>
      </div>
      <Table columns={columns as never[]} data={(data ?? []) as never[]} loading={isLoading} />
      <Modal isOpen={modal.open} onClose={() => setModal({ open: false })} title={modal.item ? 'Sửa banner' : 'Thêm banner mới'}>
        <BannerForm item={modal.item} onSuccess={() => setModal({ open: false })} />
      </Modal>
    </div>
  );
}
