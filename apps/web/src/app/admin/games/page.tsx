'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Table } from '@/components/ui/Table';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { formatDateTime, slugify } from '@/lib/utils';
import { Plus, Pencil, Trash2, X, Gamepad2 } from 'lucide-react';
import { useForm, Controller } from 'react-hook-form';
import type { Game } from '@/types';

// ─── Toggle Switch ────────────────────────────────────────────

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      className={`relative w-11 h-6 rounded-full transition-colors duration-200 ${value ? 'bg-indigo-600' : 'bg-white/10'}`}
    >
      <span
        className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${value ? 'translate-x-6' : 'translate-x-1'}`}
      />
    </button>
  );
}

// ─── GameInfoForm ─────────────────────────────────────────────

interface GameFormValues {
  name: string;
  slug: string;
  description: string;
  thumbnail_url: string;
  is_active: boolean;
}

function GameInfoForm({ item, onSuccess }: { item: Game | null; onSuccess: () => void }) {
  const qc = useQueryClient();
  const { register, handleSubmit, setValue, watch, control } = useForm<GameFormValues>({
    defaultValues: {
      name: item?.name ?? '',
      slug: item?.slug ?? '',
      description: item?.description ?? '',
      thumbnail_url: item?.thumbnail_url ?? '',
      is_active: item?.is_active ?? true,
    },
  });

  const save = useMutation({
    mutationFn: (data: GameFormValues) =>
      item ? api.put(`/api/v1/games/${item.id}`, data) : api.post('/api/v1/games', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['games'] });
      onSuccess();
    },
  });

  const thumbnailUrl = watch('thumbnail_url');

  return (
    <form onSubmit={handleSubmit((d) => save.mutate(d))} className="space-y-4">
      {/* Thumbnail preview */}
      <div className="flex gap-4 items-start">
        <div className="shrink-0 w-20 h-20 rounded-xl overflow-hidden border border-white/10 bg-white/5 flex items-center justify-center">
          {thumbnailUrl ? (
            <img src={thumbnailUrl} alt="preview" className="w-full h-full object-cover" />
          ) : (
            <Gamepad2 size={24} className="text-slate-700" />
          )}
        </div>
        <div className="flex-1">
          <label className="block text-xs font-medium text-slate-400 mb-1.5">Thumbnail URL</label>
          <input
            type="text"
            placeholder="https://..."
            {...register('thumbnail_url')}
            className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500/40"
          />
        </div>
      </div>

      {/* Name + Slug */}
      <div>
        <label className="block text-xs font-medium text-slate-400 mb-1.5">Tên game</label>
        <input
          type="text"
          placeholder="Mobile Legends"
          {...register('name')}
          onChange={(e) => {
            setValue('name', e.target.value);
            if (!item) setValue('slug', slugify(e.target.value));
          }}
          className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500/40"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-slate-400 mb-1.5">Slug</label>
        <input
          type="text"
          {...register('slug')}
          className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white font-mono placeholder-slate-500 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500/40"
        />
      </div>

      {/* Description */}
      <div>
        <label className="block text-xs font-medium text-slate-400 mb-1.5">Mô tả</label>
        <textarea
          rows={3}
          {...register('description')}
          className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500/40 resize-none"
        />
      </div>

      {/* Active toggle */}
      <div className="pt-1">
        <div className="flex items-center justify-between rounded-xl border border-white/8 bg-white/2 px-4 py-3">
          <div>
            <p className="text-sm text-white font-medium">Active</p>
            <p className="text-xs text-slate-500">Hiển thị trên storefront</p>
          </div>
          <Controller
            control={control}
            name="is_active"
            render={({ field }) => <Toggle value={field.value} onChange={field.onChange} />}
          />
        </div>
      </div>

      {save.error && (
        <p className="text-sm text-red-400">{(save.error as Error).message}</p>
      )}

      <div className="flex justify-end pt-2">
        <Button type="submit" loading={save.isPending}>
          {item ? 'Lưu thay đổi' : 'Tạo game'}
        </Button>
      </div>
    </form>
  );
}

// ─── GameDrawer ───────────────────────────────────────────────

function GameDrawer({ game, onClose }: { game: Game | null; onClose: () => void }) {
  const qc = useQueryClient();

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="fixed inset-y-0 right-0 z-50 flex flex-col w-full max-w-2xl border-l border-white/8 bg-slate-950 shadow-2xl shadow-black/50">
        {/* Header */}
        <div className="flex items-center gap-4 px-6 py-4 border-b border-white/8 shrink-0">
          {game?.thumbnail_url ? (
            <img src={game.thumbnail_url} alt={game.name} className="w-10 h-10 rounded-lg object-cover ring-1 ring-white/10" />
          ) : (
            <div className="w-10 h-10 rounded-lg bg-linear-to-br from-indigo-600 to-purple-600 flex items-center justify-center shrink-0">
              <Gamepad2 size={18} className="text-white" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-white font-semibold truncate">{game ? game.name : 'New Game'}</p>
            {game && <p className="text-xs text-slate-500 font-mono truncate">/{game.slug}</p>}
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-500 hover:text-white hover:bg-white/5 transition-all">
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          <GameInfoForm
            item={game}
            onSuccess={() => {
              qc.invalidateQueries({ queryKey: ['games'] });
              if (!game) onClose();
            }}
          />
        </div>
      </div>
    </>
  );
}

// ─── GamesPage ────────────────────────────────────────────────

export default function GamesPage() {
  const [drawer, setDrawer] = useState<{ open: boolean; game: Game | null }>({ open: false, game: null });
  const [search, setSearch] = useState('');

  const { data: games = [], isLoading } = useQuery<Game[]>({
    queryKey: ['games', search],
    queryFn: () => api.get(`/api/v1/games?search=${search}&limit=50`),
  });

  const qc = useQueryClient();
  const del = useMutation({
    mutationFn: (id: string) => api.delete(`/api/v1/games/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['games'] }),
  });

  const columns = [
    {
      key: 'game',
      header: 'Game',
      render: (r: Game) => (
        <button onClick={() => setDrawer({ open: true, game: r })} className="flex items-center gap-3 text-left group">
          {r.thumbnail_url ? (
            <img src={r.thumbnail_url} alt={r.name} className="h-10 w-10 rounded-lg object-cover shrink-0 ring-1 ring-white/5 group-hover:ring-indigo-500/40 transition-all" />
          ) : (
            <div className="h-10 w-10 rounded-lg bg-linear-to-br from-indigo-900/60 to-purple-900/60 flex items-center justify-center shrink-0">
              <Gamepad2 size={16} className="text-slate-400" />
            </div>
          )}
          <div>
            <p className="font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors">{r.name}</p>
            <p className="text-xs text-slate-400 font-mono">{r.slug}</p>
          </div>
        </button>
      ),
    },
    {
      key: 'is_active',
      header: 'Status',
      render: (r: Game) => (
        <Badge
          label={r.is_active ? 'Active' : 'Inactive'}
          className={r.is_active ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}
        />
      ),
    },
    {
      key: 'updated_at',
      header: 'Updated',
      render: (r: Game) => <span className="text-slate-400 text-xs">{formatDateTime(r.updated_at)}</span>,
    },
    {
      key: 'actions',
      header: '',
      render: (r: Game) => (
        <div className="flex gap-1 justify-end">
          <button onClick={() => setDrawer({ open: true, game: r })} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-all">
            <Pencil size={14} />
          </button>
          <button
            onClick={() => { if (confirm(`Delete "${r.name}"?`)) del.mutate(r.id); }}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500 transition-all"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Games</h1>
        <Button onClick={() => setDrawer({ open: true, game: null })} size="sm">
          <Plus size={15} /> Add Game
        </Button>
      </div>

      <div className="max-w-xs">
        <Input placeholder="Search games..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <Table columns={columns as never[]} data={(games ?? []) as never[]} loading={isLoading} emptyMessage="No games yet. Add your first game!" />

      {drawer.open && (
        <GameDrawer game={drawer.game} onClose={() => setDrawer({ open: false, game: null })} />
      )}
    </div>
  );
}
