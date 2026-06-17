'use client';
import { ShieldCheck, Zap } from 'lucide-react';

export function HeroSection() {
  return (
    <section className="relative min-h-screen flex items-center overflow-hidden pt-16">
      {/* Video background */}
      <div className="absolute inset-0 -z-10">
        <video
          autoPlay
          muted
          loop
          playsInline
          className="absolute inset-0 h-full w-full object-cover"
          src="/hero-bg.mp4"
        />
        <div className="absolute inset-0 bg-slate-950/60" />
        <div className="absolute inset-0 bg-linear-to-b from-brand-900/40 via-transparent to-slate-950" />
      </div>

      <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8 py-20 md:py-28 w-full">
        <div className="max-w-3xl mx-auto text-center">
          <h1 className="animate-fade-in-up text-5xl sm:text-6xl md:text-7xl font-black leading-[1.08] tracking-tight mb-6" style={{ animationDelay: '100ms' }}>
            Top Up Games{' '}
            <span className="text-gradient">Instantly</span>
            <br />
            <span className="text-white">Best Price Every Day</span>
          </h1>

          <p className="animate-fade-in-up text-slate-400 text-lg md:text-xl max-w-xl mx-auto mb-10 leading-relaxed" style={{ animationDelay: '200ms' }}>
            Top up diamonds, coins, and gems for 100+ popular games. Instant delivery, fully secured.
          </p>

          <div className="animate-fade-in-up flex items-center justify-center gap-6 text-xs text-slate-500" style={{ animationDelay: '300ms' }}>
            {[
              { icon: <ShieldCheck size={13} className="text-green-500" />, text: 'SSL Secured' },
              { icon: <Zap size={13} className="text-yellow-500" />, text: 'Instant Delivery' },
              { icon: <span className="text-brand-400 font-bold">24/7</span>, text: 'Support' },
            ].map(({ icon, text }) => (
              <div key={text} className="flex items-center gap-1.5">
                {icon}
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
