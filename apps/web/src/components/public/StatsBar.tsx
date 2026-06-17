'use client';
import { StatCounter } from './StatCounter';
import { useReveal } from '@/hooks/useReveal';

const STATS = [
  { raw: '100+', label: 'Games Available' },
  { raw: '500000+', label: 'Successful Transactions' },
  { raw: '99.9%', label: 'Uptime' },
  { raw: '24/7', label: 'Customer Support' },
];

export function StatsBar() {
  const ref = useReveal();

  return (
    <section
      ref={ref as React.RefObject<HTMLElement>}
      className="relative border-y border-white/5"
    >
      <div className="absolute inset-0 bg-gradient-to-r from-brand-600/5 via-accent-600/5 to-brand-600/5" />
      <div className="relative mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {STATS.map((s, i) => (
            <div key={s.label} data-reveal data-delay={String(i * 100)}>
              <StatCounter raw={s.raw} label={s.label} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
