'use client';
import { Zap, ShieldCheck, Star, Clock } from 'lucide-react';
import { useReveal } from '@/hooks/useReveal';

const FEATURES = [
  {
    icon: <Zap size={22} />,
    iconBg: 'from-yellow-500 to-orange-500',
    title: 'Instant Transactions',
    desc: '99% of transactions processed within 5 seconds via direct publisher API.',
  },
  {
    icon: <ShieldCheck size={22} />,
    iconBg: 'from-green-500 to-emerald-600',
    title: 'Top Security',
    desc: '256-bit SSL connection, end-to-end encryption. Your account and payment info are always safe.',
  },
  {
    icon: <Star size={22} />,
    iconBg: 'from-brand-500 to-accent-600',
    title: 'Reward Points',
    desc: 'Earn reward points on every transaction. Redeem for free diamonds or discounts.',
  },
  {
    icon: <Clock size={22} />,
    iconBg: 'from-sky-500 to-blue-600',
    title: '24/7 Support',
    desc: 'Our support team is always online. Response within 5 minutes via Telegram or Zalo.',
  },
];

export function WhyUs() {
  const ref = useReveal();

  return (
    <section ref={ref as React.RefObject<HTMLElement>} className="relative py-20 md:py-24 overflow-hidden">
      {/* Full-width ambient glow from bottom-left */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-tr from-brand-600/12 via-transparent to-accent-600/12" />
      <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-14" data-reveal>
          <p className="text-brand-400 text-sm font-semibold uppercase tracking-widest mb-2">Benefits</p>
          <h2 className="text-3xl md:text-4xl font-extrabold text-white">
            Why Choose <span className="text-gradient">CheapTop?</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FEATURES.map((f, i) => (
            <div
              key={f.title}
              data-reveal
              data-delay={String(i * 100)}
              className="glass hover-glow rounded-2xl p-7 hover:scale-[1.02] transition-transform duration-300"
            >
              <div className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${f.iconBg} text-white mb-5 shadow-lg animate-glow-pulse`}>
                {f.icon}
              </div>
              <h3 className="font-bold text-white mb-2">{f.title}</h3>
              <p className="text-slate-400 text-sm leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
