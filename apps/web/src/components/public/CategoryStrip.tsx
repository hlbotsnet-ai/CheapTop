'use client';
import Link from 'next/link';
import { Gamepad2 } from 'lucide-react';

const CATEGORIES = [
  { label: 'All', genre: '' },
  { label: 'MOBA', genre: 'moba' },
  { label: 'Battle Royale', genre: 'battle-royale' },
  { label: 'RPG', genre: 'rpg' },
  { label: 'FPS', genre: 'fps' },
  { label: 'Strategy', genre: 'strategy' },
  { label: 'Sports', genre: 'sports' },
  { label: 'Card Game', genre: 'card' },
];

export function CategoryStrip() {
  return (
    <section className="relative pb-8 overflow-hidden">
      <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-1 mb-4">
          <Gamepad2 size={16} className="text-slate-500" />
          <span className="text-xs text-slate-500 font-medium uppercase tracking-wider">Categories</span>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none" style={{ msOverflowStyle: 'none', scrollbarWidth: 'none' }}>
          {CATEGORIES.map((c, i) => (
            <Link
              key={c.label}
              href={c.genre ? `/games?genre=${c.genre}` : '/games'}
              className={`flex-none px-5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 whitespace-nowrap hover:scale-[1.03] ${
                i === 0
                  ? 'bg-gradient-to-r from-brand-600 to-accent-600 text-white shadow-lg shadow-brand-600/25'
                  : 'glass hover:bg-white/10 text-slate-300 hover:text-white hover-glow'
              }`}
            >
              {c.label}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
