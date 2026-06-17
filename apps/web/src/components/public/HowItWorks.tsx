'use client';
import { useReveal } from '@/hooks/useReveal';

const STEPS = [
  { step: '01', title: 'Choose a Game', desc: 'Browse and pick from 100+ games available in our catalog.' },
  { step: '02', title: 'Select a Package', desc: 'Choose the diamond, coin, or gems pack that fits your budget.' },
  { step: '03', title: 'Pay Securely', desc: 'Pay securely via VNPAY, MoMo, ZaloPay, or bank transfer.' },
  { step: '04', title: 'Get Instantly', desc: 'Transactions are processed automatically in seconds. No waiting.' },
];

export function HowItWorks() {
  const ref = useReveal();

  return (
    <section ref={ref as React.RefObject<HTMLElement>} className="relative py-20 md:py-24 overflow-hidden">
      {/* Full-width edge-to-edge background */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-accent-600/15 via-transparent to-brand-600/15" />
      <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-14" data-reveal>
          <p className="text-brand-400 text-sm font-semibold uppercase tracking-widest mb-2">Simple</p>
          <h2 className="text-3xl md:text-4xl font-extrabold text-white">
            Top Up in <span className="text-gradient">4 Steps</span>
          </h2>
          <p className="text-slate-400 mt-3 max-w-md mx-auto">Just a few clicks — get your items in seconds</p>
        </div>

        {/* Steps */}
        <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Connector line (desktop) */}
          <div className="absolute top-[52px] left-[calc(12.5%+1rem)] right-[calc(12.5%+1rem)] hidden lg:block">
            <div className="h-px bg-gradient-to-r from-transparent via-brand-500/40 to-transparent" />
          </div>

          {STEPS.map((s, i) => (
            <div
              key={s.step}
              data-reveal
              data-delay={String(i * 100)}
              className="relative glass hover-glow rounded-2xl p-7 hover:scale-[1.02] transition-transform duration-300"
            >
              {/* Step number */}
              <div className="inline-flex items-center justify-center h-12 w-12 rounded-2xl bg-gradient-to-br from-brand-600 to-accent-600 text-white font-black text-lg mb-5 shadow-lg shadow-brand-600/30">
                {s.step}
              </div>
              <h3 className="font-bold text-white text-lg mb-2">{s.title}</h3>
              <p className="text-slate-400 text-sm leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
