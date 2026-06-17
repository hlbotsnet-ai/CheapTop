'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Table } from '@/components/ui/Table';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { formatDateTime } from '@/lib/utils';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import type { User } from '@/types';

function UserForm({ item, onSuccess }: { item?: User | null; onSuccess: () => void }) {
  const qc = useQueryClient();
  const { register, handleSubmit } = useForm({
    defaultValues: {
      email: item?.email ?? '',
      full_name: item?.full_name ?? '',
      password: '',
    },
  });

  const save = useMutation({
    mutationFn: (data: object) =>
      item ? api.put(`/api/v1/users/${item.id}`, data) : api.post('/api/v1/users', data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); onSuccess(); },
  });

  return (
    <form onSubmit={handleSubmit((d) => save.mutate(d))} className="space-y-4">
      <Input label="Họ tên" placeholder="Nguyễn Văn A" {...register('full_name')} />
      <Input label="Email" type="email" placeholder="user@cheaptop.vn" {...register('email')} />
      {!item && <Input label="Mật khẩu" type="password" placeholder="••••••••" {...register('password')} />}
      {save.error && <p className="text-sm text-red-600">{(save.error as Error).message}</p>}
      <div className="flex justify-end">
        <Button type="submit" loading={save.isPending}>{item ? 'Cập nhật' : 'Tạo tài khoản'}</Button>
      </div>
    </form>
  );
}

export default function UsersPage() {
  const qc = useQueryClient();
  const [modal, setModal] = useState<{ open: boolean; item?: User | null }>({ open: false });
  const [search, setSearch] = useState('');

  const { data, isLoading } = useQuery<{ data: User[]; total: number }>({
    queryKey: ['users', search],
    queryFn: () => api.get(`/api/v1/users?search=${search}&limit=50`),
  });

  const del = useMutation({
    mutationFn: (id: string) => api.delete(`/api/v1/users/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });

  const columns = [
    {
      key: 'full_name', header: 'Tên', render: (r: User) => (
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 text-sm font-semibold shrink-0">
            {r.full_name?.[0]?.toUpperCase() ?? 'U'}
          </div>
          <div>
            <p className="font-medium text-slate-800">{r.full_name}</p>
            <p className="text-xs text-slate-400">{r.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'roles', header: 'Vai trò', render: (r: User) => (
        <div className="flex gap-1 flex-wrap">
          {r.roles?.map(({ role }) => (
            <Badge key={role.id} label={role.name} className="bg-indigo-100 text-indigo-700" />
          ))}
        </div>
      ),
    },
    { key: 'is_active', header: 'Trạng thái', render: (r: User) => <Badge label={r.is_active ? 'active' : 'inactive'} className={r.is_active ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'} /> },
    { key: 'created_at', header: 'Ngày tạo', render: (r: User) => <span className="text-slate-500">{formatDateTime(r.created_at)}</span> },
    {
      key: 'actions', header: '', render: (r: User) => (
        <div className="flex gap-1 justify-end">
          <button onClick={() => setModal({ open: true, item: r })} className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Xoá tài khoản?')) del.mutate(r.id); }} className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Tài khoản</h1>
        <Button onClick={() => setModal({ open: true, item: null })} size="sm"><Plus size={15} /> Thêm user</Button>
      </div>
      <div className="max-w-xs"><Input placeholder="Tìm theo tên, email..." value={search} onChange={(e) => setSearch(e.target.value)} /></div>
      <Table columns={columns as never[]} data={(data?.data ?? []) as never[]} loading={isLoading} />
      <Modal isOpen={modal.open} onClose={() => setModal({ open: false })} title={modal.item ? 'Sửa tài khoản' : 'Thêm tài khoản mới'}>
        <UserForm item={modal.item} onSuccess={() => setModal({ open: false })} />
      </Modal>
    </div>
  );
}
