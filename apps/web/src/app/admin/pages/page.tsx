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
import { formatDateTime, statusColor, slugify } from '@/lib/utils';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import type { Page } from '@/types';

const STATUS_OPTIONS = [
  { value: 'draft', label: 'Nháp' },
  { value: 'published', label: 'Đã đăng' },
  { value: 'archived', label: 'Lưu trữ' },
];

function PageForm({ item, onSuccess }: { item?: Page | null; onSuccess: () => void }) {
  const qc = useQueryClient();
  const { register, handleSubmit, setValue, watch } = useForm({
    defaultValues: {
      title: item?.title ?? '',
      slug: item?.slug ?? '',
      status: item?.status ?? 'draft',
    },
  });

  const save = useMutation({
    mutationFn: (data: { title: string; slug: string; status: string }) =>
      item ? api.put(`/api/v1/pages/${item.id}`, data) : api.post('/api/v1/pages', data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['pages'] }); onSuccess(); },
  });

  const titleVal = watch('title');

  return (
    <form onSubmit={handleSubmit((d) => save.mutate(d))} className="space-y-4">
      <Input
        label="Tiêu đề"
        placeholder="Về chúng tôi"
        {...register('title')}
        onChange={(e) => {
          setValue('title', e.target.value);
          if (!item) setValue('slug', slugify(e.target.value));
        }}
      />
      <Input label="Slug" placeholder="ve-chung-toi" {...register('slug')} />
      <Select label="Trạng thái" options={STATUS_OPTIONS} {...register('status')} />
      {save.error && <p className="text-sm text-red-600">{(save.error as Error).message}</p>}
      <div className="flex justify-end gap-2">
        <Button type="submit" loading={save.isPending}>
          {item ? 'Cập nhật' : 'Tạo trang'}
        </Button>
      </div>
    </form>
  );
}

export default function PagesPage() {
  const qc = useQueryClient();
  const [modal, setModal] = useState<{ open: boolean; item?: Page | null }>({ open: false });
  const [search, setSearch] = useState('');

  const { data, isLoading } = useQuery<{ data: Page[]; total: number }>({
    queryKey: ['pages', search],
    queryFn: () => api.get(`/api/v1/pages?search=${search}&limit=50`),
  });

  const del = useMutation({
    mutationFn: (id: string) => api.delete(`/api/v1/pages/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['pages'] }),
  });

  const columns = [
    { key: 'title', header: 'Tiêu đề', render: (r: Page) => <span className="font-medium text-slate-800">{r.title}</span> },
    { key: 'slug', header: 'Slug', render: (r: Page) => <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded text-slate-600">{r.slug}</code> },
    { key: 'status', header: 'Trạng thái', render: (r: Page) => <Badge label={r.status} className={statusColor(r.status)} /> },
    { key: 'updated_at', header: 'Cập nhật', render: (r: Page) => <span className="text-slate-500">{formatDateTime(r.updated_at)}</span> },
    {
      key: 'actions', header: '', render: (r: Page) => (
        <div className="flex gap-1 justify-end">
          <button onClick={() => setModal({ open: true, item: r })} className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Xoá trang này?')) del.mutate(r.id); }} className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Trang</h1>
        <Button onClick={() => setModal({ open: true, item: null })} size="sm">
          <Plus size={15} /> Thêm trang
        </Button>
      </div>
      <div className="max-w-xs">
        <Input placeholder="Tìm kiếm..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <Table columns={columns as never[]} data={(data?.data ?? []) as never[]} loading={isLoading} />
      <Modal isOpen={modal.open} onClose={() => setModal({ open: false })} title={modal.item ? 'Sửa trang' : 'Thêm trang mới'}>
        <PageForm item={modal.item} onSuccess={() => setModal({ open: false })} />
      </Modal>
    </div>
  );
}
