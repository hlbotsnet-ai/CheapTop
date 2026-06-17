'use client';
import { useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { formatFileSize, formatDateTime } from '@/lib/utils';
import { Upload, Trash2, Image as ImageIcon, Copy, Check } from 'lucide-react';
import type { MediaFile } from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

function MediaCard({ file, onDelete }: { file: MediaFile; onDelete: () => void }) {
  const [copied, setCopied] = useState(false);
  const isImage = file.mime_type.startsWith('image/');

  const copy = () => {
    navigator.clipboard.writeText(file.url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition-shadow">
      <div className="aspect-square bg-slate-100 flex items-center justify-center overflow-hidden">
        {isImage ? (
          <img src={`${API_URL}${file.url}`} alt={file.original_name} className="h-full w-full object-cover" />
        ) : (
          <ImageIcon size={32} className="text-slate-300" />
        )}
      </div>
      <div className="p-3">
        <p className="text-xs font-medium text-slate-700 truncate">{file.original_name}</p>
        <p className="text-xs text-slate-400 mt-0.5">{formatFileSize(file.size)} · {formatDateTime(file.created_at)}</p>
      </div>
      <div className="absolute inset-x-0 top-0 flex justify-end gap-1 p-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={copy} title="Copy URL" className="rounded-lg bg-white/90 p-1.5 text-slate-600 shadow-sm hover:bg-white">
          {copied ? <Check size={13} className="text-green-500" /> : <Copy size={13} />}
        </button>
        <button onClick={onDelete} className="rounded-lg bg-white/90 p-1.5 text-red-500 shadow-sm hover:bg-white">
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
}

export default function MediaPage() {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const { data, isLoading } = useQuery<{ data: MediaFile[]; total: number }>({
    queryKey: ['media'],
    queryFn: () => api.get('/api/v1/media?limit=100'),
  });

  const del = useMutation({
    mutationFn: (id: string) => api.delete(`/api/v1/media/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['media'] }),
  });

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      const form = new FormData();
      Array.from(files).forEach((f) => form.append('file', f));
      await api.post('/api/v1/media/upload', form);
      qc.invalidateQueries({ queryKey: ['media'] });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Media</h1>
        <div className="flex items-center gap-3">
          {uploading && <Spinner className="text-indigo-600" />}
          <Button size="sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
            <Upload size={15} /> Tải lên
          </Button>
          <input ref={fileRef} type="file" accept="image/*,video/*,application/pdf" multiple className="hidden" onChange={(e) => upload(e.target.files)} />
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16"><Spinner size="lg" className="text-indigo-600" /></div>
      ) : (
        <>
          <p className="text-sm text-slate-500">{data?.total ?? 0} files</p>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {data?.data.map((f) => (
              <MediaCard key={f.id} file={f} onDelete={() => { if (confirm('Xoá file này?')) del.mutate(f.id); }} />
            ))}
          </div>
          {data?.data.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <ImageIcon size={40} className="text-slate-300 mb-3" />
              <p className="text-slate-400">Chưa có file nào. Tải lên để bắt đầu.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
