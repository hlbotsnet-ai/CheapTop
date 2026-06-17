'use client';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { api } from '@/lib/api';

export function usePageTracking() {
  const pathname = usePathname();
  const lastTracked = useRef('');

  useEffect(() => {
    if (!pathname || pathname === lastTracked.current) return;
    lastTracked.current = pathname;

    // Fire and forget — never block rendering on this
    api.post('/api/v1/analytics/event', {
      type: 'pageview',
      page: pathname,
      referrer: document.referrer || undefined,
      user_agent: navigator.userAgent,
      session_id: getSessionId(),
    }).catch(() => {});
  }, [pathname]);
}

function getSessionId(): string {
  const key = 'ct_sid';
  let sid = sessionStorage.getItem(key);
  if (!sid) {
    sid = crypto.randomUUID();
    sessionStorage.setItem(key, sid);
  }
  return sid;
}
