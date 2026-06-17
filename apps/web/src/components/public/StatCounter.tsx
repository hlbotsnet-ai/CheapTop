'use client';
import { useCountUp } from '@/hooks/useCountUp';

interface StatCounterProps {
  raw: string;    // e.g. "500K+", "99.9%", "100+", "24/7"
  label: string;
}

export function StatCounter({ raw, label }: StatCounterProps) {
  // Parse: leading numeric part + everything after as suffix
  const match = raw.match(/^([\d.]+)(.*)$/);
  const numeric = match ? parseFloat(match[1]) : 0;
  const suffix = match ? match[2] : raw;
  const isStatic = !match || raw.includes('/'); // "24/7" stays static

  const { count, ref } = useCountUp(Math.round(numeric), 1800);

  const displayValue = isStatic
    ? raw
    : String(numeric).includes('.')
    ? numeric.toFixed(1) + suffix
    : count + suffix;

  return (
    <div className="text-center" data-reveal>
      <p
        ref={ref as React.RefObject<HTMLParagraphElement>}
        className="text-4xl font-black text-gradient tabular-nums leading-none"
      >
        {displayValue}
      </p>
      <p className="text-slate-400 text-sm mt-2 font-medium">{label}</p>
    </div>
  );
}
