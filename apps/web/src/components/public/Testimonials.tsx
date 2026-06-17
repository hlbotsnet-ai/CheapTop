'use client';
import { Star } from 'lucide-react';
import { useReveal } from '@/hooks/useReveal';

const TESTIMONIALS = [
  {
    name: 'Jackie Chan',
    handle: '@jackie_chan',
    avatar: 'JK',
    avatarBg: 'from-indigo-500 to-purple-600',
    stars: 5,
    text: 'MLBB top-up was super fast — diamonds in my account in under 3 seconds. Way cheaper than the official app, and totally trustworthy.',
  },
  {
    name: 'Charie',
    handle: '@charie.gamer',
    avatar: 'CR',
    avatarBg: 'from-pink-500 to-rose-600',
    stars: 5,
    text: 'Used it for 6 months and never had a single issue. Support replies lightning fast on Telegram. 10/10 recommend!',
  },
  {
    name: 'Jack 97',
    handle: '@jack_97',
    avatar: 'J9',
    avatarBg: 'from-orange-500 to-amber-600',
    stars: 5,
    text: 'Free Fire top-ups here are always 10-15% cheaper than the official app. I stack up reward points and redeem great deals.',
  },
];

export function Testimonials() {
  const ref = useReveal();

  return (
    <section ref={ref as React.RefObject<HTMLElement>} className="relative py-20 md:py-24 overflow-hidden">
      {/* Full-width star field effect */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-transparent via-accent-600/10 to-transparent" />
      <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-14" data-reveal>
          <p className="text-brand-400 text-sm font-semibold uppercase tracking-widest mb-2">Reviews</p>
          <h2 className="text-3xl md:text-4xl font-extrabold text-white">
            What Gamers <span className="text-gradient">Are Saying</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {TESTIMONIALS.map((t, i) => (
            <div
              key={t.handle}
              data-reveal
              data-delay={String(i * 150)}
              className="glass hover-glow rounded-2xl p-7 hover:scale-[1.01] transition-transform duration-300"
            >
              {/* Stars */}
              <div className="flex gap-1 mb-4">
                {Array.from({ length: t.stars }).map((_, j) => (
                  <Star key={j} size={14} className="text-yellow-400 fill-yellow-400" />
                ))}
              </div>

              {/* Quote */}
              <p className="text-slate-300 text-sm leading-relaxed mb-5">"{t.text}"</p>

              {/* User */}
              <div className="flex items-center gap-3">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${t.avatarBg} text-white font-bold text-sm flex-shrink-0`}>
                  {t.avatar}
                </div>
                <div>
                  <p className="text-white font-semibold text-sm">{t.name}</p>
                  <p className="text-slate-500 text-xs">{t.handle}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
