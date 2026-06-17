'use client';
import Link from 'next/link';
import { ArrowRight, Zap } from 'lucide-react';
import { useReveal } from '@/hooks/useReveal';

export function CtaBanner() {
  const ref = useReveal();

  return (
    <section ref={ref as React.RefObject<HTMLElement>} className="py-16 md:py-20">
      <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8">
        <div
          data-reveal
          className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-brand-700 via-brand-600 to-accent-600 p-10 md:p-16 text-center"
        >
          {/* Mesh pattern */}
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage: `
                linear-gradient(to right, rgb(255 255 255 / 0.1) 1px, transparent 1px),
                linear-gradient(to bottom, rgb(255 255 255 / 0.1) 1px, transparent 1px)
              `,
              backgroundSize: '40px 40px',
            }}
          />
          {/* Glow orb */}
          <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full opacity-30 animate-float"
            style={{ background: 'radial-gradient(circle, rgb(255 255 255 / 0.3) 0%, transparent 70%)' }} />

          <div className="relative">
            <div className="inline-flex items-center gap-2 bg-white/10 rounded-full px-4 py-1.5 text-white/80 text-xs font-medium mb-5">
              <Zap size={12} /> New Member Offer
            </div>
            <h2 className="text-3xl md:text-4xl font-extrabold text-white mb-4">
              Get 100 Reward Points Now
            </h2>
            <p className="text-white/70 text-lg mb-8 max-w-lg mx-auto">
              Sign up for free and make your first top-up to earn 100 reward points — redeemable as a discount on your next order.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/register"
                className="shimmer-surface inline-flex items-center gap-2 bg-white text-brand-700 hover:bg-brand-50 px-8 py-4 rounded-2xl font-bold text-base transition-all hover:scale-[1.03] shadow-xl"
              >
                Sign Up Now — Free <ArrowRight size={16} />
              </Link>
              <Link
                href="/games"
                className="inline-flex items-center gap-2 text-white/80 hover:text-white text-sm transition-colors"
              >
                Or top up without an account →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
