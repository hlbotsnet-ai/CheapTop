'use client';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Table } from '@/components/ui/Table';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { formatDateTime } from '@/lib/utils';
import { useState } from 'react';
import type { AuditLog } from '@/types';

const RESOURCE_OPTIONS = [
  { value: '', label: 'Tất cả' },
  { value: 'page', label: 'Page' },
  { value: 'game', label: 'Game' },
  { value: 'user', label: 'User' },
  { value: 'order', label: 'Order' },
  { value: 'coupon', label: 'Coupon' },
  { value: 'banner', label: 'Banner' },
  { value: 'settings', label: 'Settings' },
];

export default function AuditPage() {
  const [resource, setResource] = useState('');

  const { data, isLoading } = useQuery<{ data: AuditLog[]; total: number }>({
    queryKey: ['audit', resource],
    queryFn: () => api.get(`/api/v1/audit?${resource ? `resource=${resource}&` : ''}limit=50`),
  });

  const columns = [
    { key: 'action', header: 'Hành động', render: (r: AuditLog) => <code className="text-xs bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded font-mono">{r.action}</code> },
    { key: 'resource', header: 'Resource', render: (r: AuditLog) => <span className="text-slate-600">{r.resource}{r.resource_id ? <span className="text-slate-400"> / {r.resource_id.slice(0, 8)}...</span> : ''}</span> },
    { key: 'user_id', header: 'User ID', render: (r: AuditLog) => <span className="font-mono text-xs text-slate-400">{r.user_id?.slice(0, 12) ?? 'system'}...</span> },
    { key: 'ip_address', header: 'IP', render: (r: AuditLog) => <span className="text-slate-500">{r.ip_address ?? '—'}</span> },
    { key: 'created_at', header: 'Thời gian', render: (r: AuditLog) => <span className="text-slate-500">{formatDateTime(r.created_at)}</span> },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Audit Log</h1>
        <span className="text-sm text-slate-500">Tổng: {data?.total ?? 0} bản ghi</span>
      </div>
      <div className="max-w-xs">
        <Select placeholder="Tất cả resource" options={RESOURCE_OPTIONS} value={resource} onChange={(e) => setResource(e.target.value)} />
      </div>
      <Table columns={columns as never[]} data={(data?.data ?? []) as never[]} loading={isLoading} />
    </div>
  );
}
