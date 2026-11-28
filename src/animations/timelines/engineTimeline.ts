import { RefObject } from 'react';
import { gsap, initGsap } from '../gsap/config';
import {
  MotionProfile,
  ResponsiveMotionManager,
  ScrollProgressManager,
} from '../engine';

interface EngineScrollTimelineOptions {
  readonly sectionEl: HTMLElement;
  readonly pinEl: HTMLElement;
  readonly progressRef: RefObject<number>;
  readonly moduleCount: number;
  readonly onActiveModuleChange: (index: number) => void;
  readonly profile: MotionProfile;
  readonly responsive: ResponsiveMotionManager;
  readonly progress: ScrollProgressManager;
}

/**
 * GSAP ScrollTrigger choreography for Section 02 — ARCHON Mastering Engine Overview.
 *
 * - Desktop (>= 1024px): Pinned horizontal sequential activation (+=275%) with scrubbed backdrop.
 * - Tablet & Mobile (< 1024px): Unpinned vertical sequence with lightweight card reveals.
 */
export function buildEngineScrollTimeline({
  sectionEl,
  pinEl,
  progressRef,
  moduleCount,
  onActiveModuleChange,
  profile,
  responsive,
  progress,
}: EngineScrollTimelineOptions): void {
  initGsap();

  if (profile.reducedMotion) return;

  // Desktop (>= 1024px): Pinned horizontal sequential activation
  if (profile.tier === 'desktop' && profile.allowPinning) {
    let lastActive = -1;

    gsap.set('.engine-progress-fill', { scaleX: 0, transformOrigin: 'left center' });
    gsap.set('.engine-backdrop-zoom', { scale: 1.03 });

    const tl = gsap.timeline({
      scrollTrigger: {
        id: 'archon-pin-engine',
        trigger: sectionEl,
        start: 'top top',
        end: responsive.getScaledPinEnd(275),
        pin: pinEl,
        scrub: Math.max(0.4, profile.scrubSmoothness * 0.82),
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const p = self.progress;
          progressRef.current = p;
          progress.publishPinnedProgress('engine', p, self.direction < 0 ? -1 : 1);

          // Map normalized scroll progress [0..1] cleanly across 0..4 (forward & reverse)
          const nextIdx = Math.min(moduleCount - 1, Math.max(0, Math.floor(p * moduleCount)));
          if (nextIdx !== lastActive) {
            lastActive = nextIdx;
            onActiveModuleChange(nextIdx);
          }
        },
      },
    });

    tl.to('.engine-progress-fill', { scaleX: 1, ease: 'none', duration: 1 }, 0);
    tl.to('.engine-backdrop-zoom', { scale: 1.12, ease: 'none', duration: 1 }, 0);
    return;
  }

  // Tablet & Mobile (< 1024px): Natural vertical scroll with subtle card reveals
  const cards = sectionEl.querySelectorAll<HTMLElement>('.engine-mobile-card');
  cards.forEach((card) => {
    gsap.fromTo(
      card,
      { opacity: 0, y: 20 },
      {
        opacity: 1,
        y: 0,
        duration: profile.revealDuration,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: card,
          start: 'top 86%',
          once: true,
        },
      }
    );
  });
}
