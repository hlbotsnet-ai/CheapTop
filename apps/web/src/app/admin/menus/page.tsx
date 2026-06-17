'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Table } from '@/components/ui/Table';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { formatDateTime } from '@/lib/utils';
import { Plus, Pencil, Trash2, ChevronRight } from 'lucide-react';
import { useForm } from 'react-hook-form';
import type { Menu } from '@/types';

const LOCATION_OPTIONS = [
  { value: 'main', label: 'Menu chính' },
  { value: 'footer', label: 'Footer' },
  { value: 'mobile', label: 'Mobile' },
];

function MenuForm({ item, onSuccess }: { item?: Menu | null; onSuccess: () => void }) {
  const qc = useQueryClient();
  const { register, handleSubmit } = useForm({
    defaultValues: { name: item?.name ?? '', location: item?.location ?? 'main' },
  });
  const save = useMutation({
    mutationFn: (data: object) =>
      item ? api.put(`/api/v1/menus/${item.id}`, data) : api.post('/api/v1/menus', data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['menus'] }); onSuccess(); },
  });
  return (
    <form onSubmit={handleSubmit((d) => save.mutate(d))} className="space-y-4">
      <Input label="Tên menu" placeholder="Menu chính" {...register('name')} />
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-slate-700">Vị trí</label>
        <select {...register('location')} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
          {LOCATION_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>
      {save.error && <p className="text-sm text-red-600">{(save.error as Error).message}</p>}
      <div className="flex justify-end">
        <Button type="submit" loading={save.isPending}>{item ? 'Cập nhật' : 'Tạo menu'}</Button>
      </div>
    </form>
  );
}

export default function MenusPage() {
  const qc = useQueryClient();
  const [modal, setModal] = useState<{ open: boolean; item?: Menu | null }>({ open: false });

  const { data, isLoading } = useQuery<Menu[]>({
    queryKey: ['menus'],
    queryFn: () => api.get('/api/v1/menus'),
  });

  const del = useMutation({
    mutationFn: (id: string) => api.delete(`/api/v1/menus/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['menus'] }),
  });

  const columns = [
    { key: 'name', header: 'Tên menu', render: (r: Menu) => <span className="font-medium text-slate-800">{r.name}</span> },
    { key: 'location', header: 'Vị trí', render: (r: Menu) => <code className="text-xs bg-slate-100 px-2 py-0.5 rounded text-slate-600">{r.location}</code> },
    { key: 'items', header: 'Số mục', render: (r: Menu) => <span className="text-slate-500">{r.items?.length ?? 0} mục</span> },
    { key: 'updated_at', header: 'Cập nhật', render: (r: Menu) => <span className="text-slate-500">{formatDateTime(r.updated_at)}</span> },
    {
      key: 'actions', header: '', render: (r: Menu) => (
        <div className="flex gap-1 justify-end">
          <button onClick={() => setModal({ open: true, item: r })} className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Xoá menu này?')) del.mutate(r.id); }} className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Menu</h1>
        <Button onClick={() => setModal({ open: true, item: null })} size="sm"><Plus size={15} /> Thêm menu</Button>
      </div>
      <Table columns={columns as never[]} data={(data ?? []) as never[]} loading={isLoading} />
      <Modal isOpen={modal.open} onClose={() => setModal({ open: false })} title={modal.item ? 'Sửa menu' : 'Thêm menu mới'}>
        <MenuForm item={modal.item} onSuccess={() => setModal({ open: false })} />
      </Modal>
    </div>
  );
}
