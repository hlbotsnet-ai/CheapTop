'use client';
import { useEffect, useRef } from 'react';

/**
 * Observes all [data-reveal] descendants of the returned ref element.
 * Adds 'is-visible' class when each enters the viewport.
 * CSS in globals.css handles the actual transition.
 */
export function useReveal(threshold = 0.12) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold }
    );

    el.querySelectorAll('[data-reveal]').forEach((node) => observer.observe(node));

    return () => observer.disconnect();
  }, [threshold]);

  return ref;
}
