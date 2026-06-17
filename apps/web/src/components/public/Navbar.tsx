'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Zap, Menu, X, User } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

const NAV_LINKS: { href: string; label: string }[] = [
  // { href: '/games', label: 'Top Up' },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-slate-900/90 backdrop-blur-xl border-b border-white/5 shadow-2xl'
          : 'bg-transparent'
      }`}
    >
      <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">

          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 text-white font-bold text-xl">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-600 to-accent-600 animate-glow-pulse shadow-lg">
              <Zap size={16} className="text-white" strokeWidth={2.5} />
            </div>
            <span className="text-gradient font-extrabold tracking-tight">CheapTop</span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  pathname.startsWith(l.href)
                    ? 'text-gradient bg-white/8'
                    : 'text-slate-300 hover:text-white hover:bg-white/8'
                }`}
              >
                {l.label}
              </Link>
            ))}
          </nav>

          {/* Desktop actions */}
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <>
                <Link
                  href="/account"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-brand-600 to-accent-600 text-white hover:opacity-90 transition-opacity shadow-lg"
                >
                  <User size={16} />
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-sm text-slate-300 hover:text-white transition-colors px-3 py-2"
                >
                  Log In
                </Link>
                <Link
                  href="/register"
                  className="shimmer-surface text-sm bg-gradient-to-r from-brand-600 to-accent-600 hover:opacity-90 text-white px-5 py-2.5 rounded-xl font-semibold transition-opacity shadow-lg shadow-brand-600/30"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>

          {/* Mobile toggle */}
          <button
            onClick={() => setOpen(!open)}
            className="md:hidden flex items-center justify-center h-9 w-9 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* Mobile menu — CSS grid-template-rows animation */}
        <div className={`mobile-menu md:hidden ${open ? 'open' : ''}`}>
          <div>
            <div className="glass-strong rounded-2xl mb-4 p-3 space-y-1">
              {NAV_LINKS.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className={`block px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    pathname.startsWith(l.href)
                      ? 'text-gradient bg-white/8'
                      : 'text-slate-300 hover:text-white hover:bg-white/8'
                  }`}
                >
                  {l.label}
                </Link>
              ))}
              <div className="border-t border-white/8 pt-3 mt-2 flex flex-col gap-2">
                {user ? (
                  <Link
                    href="/account"
                    onClick={() => setOpen(false)}
                    className="block px-4 py-2.5 text-sm text-slate-300 hover:text-white rounded-xl hover:bg-white/8 transition-colors"
                  >
                    Account
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/login"
                      onClick={() => setOpen(false)}
                      className="block px-4 py-2.5 text-sm text-slate-300 hover:text-white rounded-xl hover:bg-white/8 transition-colors"
                    >
                      Log In
                    </Link>
                    <Link
                      href="/register"
                      onClick={() => setOpen(false)}
                      className="block px-4 py-2.5 text-sm text-center bg-gradient-to-r from-brand-600 to-accent-600 text-white rounded-xl font-semibold"
                    >
                      Sign Up Free
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
