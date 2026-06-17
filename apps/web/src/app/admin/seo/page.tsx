'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Table } from '@/components/ui/Table';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';

interface SeoItem { id: string; resource: string; resource_id: string; meta_title?: string; meta_desc?: string; canonical_url?: string; updated_at: string; }

function SeoForm({ item, onSuccess }: { item?: SeoItem | null; onSuccess: () => void }) {
  const qc = useQueryClient();
  const { register, handleSubmit } = useForm({
    defaultValues: {
      resource: item?.resource ?? '',
      resource_id: item?.resource_id ?? '',
      meta_title: item?.meta_title ?? '',
      meta_desc: item?.meta_desc ?? '',
      canonical_url: item?.canonical_url ?? '',
    },
  });
  const save = useMutation({
    mutationFn: (data: { resource: string; resource_id: string; meta_title?: string; meta_desc?: string; canonical_url?: string }) =>
      api.put(`/api/v1/seo/${data.resource}/${data.resource_id}`, {
        meta_title: data.meta_title,
        meta_desc: data.meta_desc,
        canonical_url: data.canonical_url,
      }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['seo'] }); onSuccess(); },
  });
  return (
    <form onSubmit={handleSubmit((d) => save.mutate(d))} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Input label="Resource" placeholder="page / post / game" {...register('resource')} />
        <Input label="Resource ID" placeholder="UUID" {...register('resource_id')} />
      </div>
      <Input label="Meta Title" placeholder="Tiêu đề SEO (≤60 ký tự)" {...register('meta_title')} />
      <Textarea label="Meta Description" placeholder="Mô tả SEO (≤160 ký tự)" rows={3} {...register('meta_desc')} />
      <Input label="Canonical URL" placeholder="https://cheaptop.vn/page" {...register('canonical_url')} />
      {save.error && <p className="text-sm text-red-600">{(save.error as Error).message}</p>}
      <div className="flex justify-end">
        <Button type="submit" loading={save.isPending}>Lưu SEO</Button>
      </div>
    </form>
  );
}

export default function SeoPage() {
  const qc = useQueryClient();
  const [modal, setModal] = useState<{ open: boolean; item?: SeoItem | null }>({ open: false });

  const { data, isLoading } = useQuery<SeoItem[]>({
    queryKey: ['seo'],
    queryFn: () => api.get('/api/v1/seo'),
  });

  const columns = [
    { key: 'resource', header: 'Resource', render: (r: SeoItem) => <code className="text-xs bg-slate-100 px-2 py-0.5 rounded text-slate-600">{r.resource}</code> },
    { key: 'resource_id', header: 'ID', render: (r: SeoItem) => <span className="font-mono text-xs text-slate-400">{r.resource_id.slice(0, 12)}...</span> },
    { key: 'meta_title', header: 'Meta Title', render: (r: SeoItem) => <span className="text-slate-700 truncate max-w-xs block">{r.meta_title || '—'}</span> },
    { key: 'meta_desc', header: 'Meta Desc', render: (r: SeoItem) => <span className="text-slate-500 truncate max-w-xs block">{r.meta_desc || '—'}</span> },
    {
      key: 'actions', header: '', render: (r: SeoItem) => (
        <button onClick={() => setModal({ open: true, item: r })} className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"><Pencil size={14} /></button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">SEO</h1>
        <Button onClick={() => setModal({ open: true, item: null })} size="sm"><Plus size={15} /> Thêm SEO</Button>
      </div>
      <Table columns={columns as never[]} data={(data ?? []) as never[]} loading={isLoading} emptyMessage="Chưa có cấu hình SEO nào" />
      <Modal isOpen={modal.open} onClose={() => setModal({ open: false })} title={modal.item ? 'Sửa SEO' : 'Thêm cấu hình SEO'} size="lg">
        <SeoForm item={modal.item} onSuccess={() => setModal({ open: false })} />
      </Modal>
    </div>
  );
}
