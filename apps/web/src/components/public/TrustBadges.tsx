'use client';
import { useReveal } from '@/hooks/useReveal';

const PAYMENT_METHODS = [
  {
    name: 'Visa',
    logo: (
      <svg viewBox="0 0 80 40" className="h-7 w-auto" fill="none">
        <rect width="80" height="40" rx="6" fill="#1a1f71" />
        <text x="40" y="27" textAnchor="middle" fill="white" fontSize="18" fontWeight="900" fontFamily="Arial" letterSpacing="-1">VISA</text>
      </svg>
    ),
  },
  {
    name: 'Mastercard',
    logo: (
      <svg viewBox="0 0 80 40" className="h-7 w-auto" fill="none">
        <rect width="80" height="40" rx="6" fill="#1e293b" stroke="rgb(255 255 255 / 0.1)" strokeWidth="1" />
        <circle cx="30" cy="20" r="12" fill="#eb001b" />
        <circle cx="50" cy="20" r="12" fill="#f79e1b" />
        <ellipse cx="40" cy="20" rx="5" ry="12" fill="#ff5f00" />
      </svg>
    ),
  },
  {
    name: 'PayPal',
    logo: (
      <svg viewBox="0 0 90 40" className="h-7 w-auto" fill="none">
        <rect width="90" height="40" rx="6" fill="#003087" />
        <text x="45" y="27" textAnchor="middle" fill="white" fontSize="15" fontWeight="bold" fontFamily="Arial">PayPal</text>
      </svg>
    ),
  },
  {
    name: 'Apple Pay',
    logo: (
      <svg viewBox="0 0 100 40" className="h-7 w-auto" fill="none">
        <rect width="100" height="40" rx="6" fill="#000000" stroke="rgb(255 255 255 / 0.15)" strokeWidth="1" />
        <text x="50" y="26" textAnchor="middle" fill="white" fontSize="13" fontWeight="600" fontFamily="-apple-system, Arial">Apple Pay</text>
      </svg>
    ),
  },
  {
    name: 'Google Pay',
    logo: (
      <svg viewBox="0 0 110 40" className="h-7 w-auto" fill="none">
        <rect width="110" height="40" rx="6" fill="#1e293b" stroke="rgb(255 255 255 / 0.15)" strokeWidth="1" />
        <text x="55" y="18" textAnchor="middle" fill="#94a3b8" fontSize="8" fontWeight="600" fontFamily="Arial" letterSpacing="1">G</text>
        <text x="55" y="29" textAnchor="middle" fill="white" fontSize="13" fontWeight="600" fontFamily="Arial">Google Pay</text>
      </svg>
    ),
  },
  {
    name: 'American Express',
    logo: (
      <svg viewBox="0 0 100 40" className="h-7 w-auto" fill="none">
        <rect width="100" height="40" rx="6" fill="#2e77bc" />
        <text x="50" y="27" textAnchor="middle" fill="white" fontSize="12" fontWeight="bold" fontFamily="Arial" letterSpacing="0.5">AMEX</text>
      </svg>
    ),
  },
  {
    name: 'Stripe',
    logo: (
      <svg viewBox="0 0 80 40" className="h-7 w-auto" fill="none">
        <rect width="80" height="40" rx="6" fill="#635bff" />
        <text x="40" y="27" textAnchor="middle" fill="white" fontSize="15" fontWeight="bold" fontFamily="Arial">stripe</text>
      </svg>
    ),
  },
  {
    name: 'Crypto',
    logo: (
      <svg viewBox="0 0 90 40" className="h-7 w-auto" fill="none">
        <rect width="90" height="40" rx="6" fill="#1e293b" stroke="rgb(255 255 255 / 0.1)" strokeWidth="1" />
        <text x="45" y="16" textAnchor="middle" fill="#f7931a" fontSize="11" fontWeight="bold" fontFamily="Arial">₿ Crypto</text>
        <text x="45" y="30" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="Arial">BTC · ETH · USDT</text>
      </svg>
    ),
  },
];

export function TrustBadges() {
  const ref = useReveal();

  return (
    <section ref={ref as React.RefObject<HTMLElement>} className="py-12">
      <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8">
        <div data-reveal className="glass rounded-2xl px-8 py-7">
          <p className="text-center text-xs text-slate-500 font-semibold uppercase tracking-widest mb-5">
            Worldwide Payment Methods
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            {PAYMENT_METHODS.map((m) => (
              <div
                key={m.name}
                className="opacity-60 hover:opacity-100 transition-opacity duration-200"
                title={m.name}
              >
                {m.logo}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
