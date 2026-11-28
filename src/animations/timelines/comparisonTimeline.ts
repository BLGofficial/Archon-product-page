import { RefObject } from 'react';
import { gsap, initGsap } from '../gsap/config';

interface ComparisonTimelineOptions {
  sectionEl: HTMLElement;
  userInteractedRef: RefObject<boolean>;
  onSplitPreviewUpdate: (pct: number | null) => void;
}

/**
 * Subtle GSAP ScrollTrigger reveal for Section 09 — Before / After Comparison.
 * - Reveals the split-screen console cleanly
 * - Sweeps the gold divider smoothly (28% -> 72% -> 50%) so visitors see both panels react
 * - Cancels immediately if the visitor drags or clicks the slider
 */
export function buildComparisonRevealTimeline({
  sectionEl,
  userInteractedRef,
  onSplitPreviewUpdate,
}: ComparisonTimelineOptions): gsap.core.Timeline {
  initGsap();

  gsap.set('.comp-console-shell', { opacity: 0, y: 24 });
  gsap.set('.comp-ab-card', { opacity: 0, y: 18 });

  const splitProxy = { pct: 50 };

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: sectionEl,
      start: 'top 76%',
      once: true,
    },
    defaults: { ease: 'power3.out' },
  });

  tl.to('.comp-console-shell', { opacity: 1, y: 0, duration: 0.68 }, 0);

  // Subtle introductory divider glide to illustrate the split comparison
  tl.to(
    splitProxy,
    {
      pct: 28,
      duration: 0.58,
      ease: 'power2.inOut',
      onUpdate: () => {
        if (!userInteractedRef.current) onSplitPreviewUpdate(splitProxy.pct);
      },
    },
    0.45
  );
  tl.to(
    splitProxy,
    {
      pct: 72,
      duration: 0.72,
      ease: 'power2.inOut',
      onUpdate: () => {
        if (!userInteractedRef.current) onSplitPreviewUpdate(splitProxy.pct);
      },
    },
    1.08
  );
  tl.to(
    splitProxy,
    {
      pct: 50,
      duration: 0.55,
      ease: 'power2.out',
      onUpdate: () => {
        if (!userInteractedRef.current) onSplitPreviewUpdate(splitProxy.pct);
      },
      onComplete: () => {
        onSplitPreviewUpdate(null);
      },
    },
    1.85
  );

  tl.to(
    '.comp-ab-card',
    { opacity: 1, y: 0, duration: 0.55, stagger: 0.12 },
    0.55
  );

  return tl;
}
