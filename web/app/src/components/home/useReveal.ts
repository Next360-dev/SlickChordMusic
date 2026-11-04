import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { RefObject } from 'react';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const scroller = () => document.getElementById('scrollable-page') ?? undefined;

/**
 * Fades and lifts every `[data-reveal]` inside [scope] into place as it
 * scrolls into view, in small staggered batches. Transform and opacity only,
 * once per element, and skipped entirely for Reduce Motion. [key] re-runs it
 * when the number of items changes.
 */
export function useReveal(scope: RefObject<HTMLElement | null>, key: number) {
  useGSAP(
    () => {
      const root = scope.current;
      if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const targets = gsap.utils.toArray<HTMLElement>('[data-reveal]', root);
      if (!targets.length) return;
      gsap.set(targets, { opacity: 0, y: 18 });
      // An element, not a selector: GSAP scopes selector strings to the component.
      ScrollTrigger.batch(targets, {
        scroller: scroller(),
        start: 'top 96%',
        once: true,
        batchMax: 8,
        interval: 0.08,
        onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, duration: 0.65, ease: 'power3.out', stagger: 0.06, overwrite: true, clearProps: 'transform' }),
      });
    },
    { scope, dependencies: [key], revertOnUpdate: true },
  );
}
