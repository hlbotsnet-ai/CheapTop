'use client';

import { Gamepad2, Search } from 'lucide-react';
import { useReveal } from '@/hooks/useReveal';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Game } from '@/types';

function GameCard({ game }: { game: Game }) {
  const openChat = () => {
    window.dispatchEvent(new CustomEvent('cheaptop:open-chat', { detail: { gameName: game.name } }));
  };

  return (
    <div className="group flex flex-col gap-2.5">
      {/* Square app-icon thumbnail */}
      <div className="relative aspect-square rounded-[22px] overflow-hidden bg-[#1a1b3a] shadow-lg hover:scale-[1.04] transition-transform duration-300">
        {game.thumbnail_url ? (
          <img
            src={game.thumbnail_url}
            alt={game.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Gamepad2 size={32} className="text-slate-600" />
          </div>
        )}
      </div>

      {/* Name */}
      <p className="font-bold text-sm text-white leading-tight line-clamp-2 px-0.5">{game.name}</p>

      {/* Top Up button — pill style like gig.vn */}
      <button
        onClick={openChat}
        className="w-full py-2 rounded-full text-xs font-semibold text-indigo-300 hover:text-white transition-colors duration-200"
        style={{ background: 'rgba(99,102,241,0.18)', border: '1px solid rgba(99,102,241,0.35)' }}
      >
        Top Up Now
      </button>
    </div>
  );
}

export function FeaturedGames({ search = '', onSearchChange }: { search?: string; onSearchChange?: (v: string) => void }) {
  const ref = useReveal();

  const { data: allGames = [] } = useQuery<Game[]>({
    queryKey: ['all-games'],
    queryFn: () => api.get('/api/v1/games?active=true'),
  });

  const games = search.trim()
    ? allGames.filter((g) => g.name.toLowerCase().includes(search.trim().toLowerCase()))
    : allGames;

  return (
    <section ref={ref as React.RefObject<HTMLElement>} className="relative py-20 md:py-24 overflow-hidden">
      <div className="absolute inset-0 -z-10 bg-linear-to-b from-transparent via-brand-600/10 to-transparent" />
      <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8">
        {/* Search bar */}
        <div className="relative max-w-md mb-8">
          <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder="Search for a game..."
            className="w-full pl-11 pr-4 py-3 glass-strong rounded-2xl text-white placeholder-slate-500 text-sm focus:outline-none focus:border-brand-500/60 transition-all"
          />
        </div>

        {/* Grid */}
        {games.length === 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="glass rounded-2xl overflow-hidden animate-pulse">
                <div className="aspect-4/3 bg-white/5" />
                <div className="p-3 space-y-2">
                  <div className="h-3 bg-white/5 rounded w-3/4" />
                  <div className="h-2 bg-white/5 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {games.map((g, i) => (
              <div
                key={g.id}
                className="animate-fade-in-up"
                style={{ animationDelay: `${Math.min(i * 80, 400)}ms` }}
              >
                <GameCard game={g} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
