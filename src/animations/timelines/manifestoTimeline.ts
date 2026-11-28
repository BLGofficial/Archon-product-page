import { RefObject } from 'react';
import { gsap, initGsap } from '../gsap/config';
import {
  MotionProfile,
  ResponsiveMotionManager,
  ScrollProgressManager,
} from '../engine';

interface ManifestoTimelineOptions {
  readonly sectionEl: HTMLElement;
  readonly pinEl: HTMLElement;
  readonly progressRef: RefObject<number>;
  readonly profile: MotionProfile;
  readonly responsive: ResponsiveMotionManager;
  readonly progress: ScrollProgressManager;
}

/**
 * GSAP ScrollTrigger choreography for Section 01 — Manifesto ("Sound Becomes Matter").
 *
 * - Desktop: Full pinned choreography (+=240%) with simultaneous cyan/gold glow layers & camera push.
 * - Tablet: Reduced pin duration (+=149%) with fewer simultaneous glow layers.
 * - Mobile: Unpinned natural flow with lightweight reveal transitions only.
 */
export function buildManifestoScrollTimeline({
  sectionEl,
  pinEl,
  progressRef,
  profile,
  responsive,
  progress,
}: ManifestoTimelineOptions): void {
  initGsap();

  if (profile.reducedMotion) return;

  // Mobile (< 768px): Unpinned natural scroll with lightweight reveal animations
  if (!profile.allowPinning) {
    const mobileBlocks = sectionEl.querySelectorAll<HTMLElement>('.manifesto-mobile-reveal');
    mobileBlocks.forEach((el) => {
      gsap.fromTo(
        el,
        { opacity: 0, y: 18 },
        {
          opacity: 1,
          y: 0,
          duration: profile.revealDuration,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            once: true,
          },
        }
      );
    });
    return;
  }

  const intensity = profile.cameraIntensity;

  // Establish initial visual states
  gsap.set('.manifesto-stage-1', { opacity: 1, y: 0 });
  gsap.set('.manifesto-stage-2', { opacity: 0, y: 40 });
  gsap.set('.manifesto-stage-3', { opacity: 0, y: 40 });
  gsap.set('.manifesto-dimensions-rail', { opacity: 0, y: 28 });
  gsap.set('.manifesto-camera-layer', { scale: 1.02, yPercent: 0 });
  gsap.set('.manifesto-canvas-layer', { scale: 1, xPercent: -2 * intensity, opacity: 0.72 });
  gsap.set('.manifesto-cyan-glow', { opacity: 0.55, xPercent: -6 * intensity });
  gsap.set('.manifesto-gold-glow', { opacity: 0.28, xPercent: 6 * intensity, scale: 0.94 });
  gsap.set('.manifesto-progress-bar', { scaleX: 0, transformOrigin: 'left center' });

  // Large display mask reveal as Manifesto approaches viewport top
  gsap.fromTo(
    '.manifesto-stage-1-mask',
    { yPercent: 108, opacity: 0 },
    {
      yPercent: 0,
      opacity: 1,
      ease: 'power3.out',
      scrollTrigger: {
        id: 'archon-manifesto-mask',
        trigger: sectionEl,
        start: 'top 80%',
        end: 'top 12%',
        scrub: Math.max(0.3, profile.scrubSmoothness * 0.8),
        invalidateOnRefresh: true,
      },
    }
  );

  const tl = gsap.timeline({
    scrollTrigger: {
      id: 'archon-pin-manifesto',
      trigger: sectionEl,
      start: 'top top',
      end: responsive.getScaledPinEnd(240),
      pin: pinEl,
      scrub: profile.scrubSmoothness,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        progressRef.current = self.progress;
        progress.publishPinnedProgress('manifesto', self.progress, self.direction < 0 ? -1 : 1);
      },
    },
  });

  // Global manifesto progress hairline
  tl.to('.manifesto-progress-bar', { scaleX: 1, ease: 'none', duration: 1 }, 0);

  // Frequency canvas lateral progression
  tl.to(
    '.manifesto-canvas-layer',
    { xPercent: 2 * intensity, opacity: 1, ease: 'none', duration: 0.72 },
    0
  );

  // Secondary glow plane parallax runs on desktop only to reduce simultaneous layers on tablet
  if (profile.allowSimultaneousLayers) {
    tl.to(
      '.manifesto-cyan-glow',
      { xPercent: 10, opacity: 0.82, ease: 'none', duration: 0.55 },
      0
    );
    tl.to(
      '.manifesto-gold-glow',
      { xPercent: -6, opacity: 0.78, scale: 1.08, ease: 'none', duration: 0.65 },
      0.22
    );
  }

  // Engineered camera progression into Five Processing Dimensions
  tl.to(
    '.manifesto-camera-layer',
    { scale: 1 + 0.08 * intensity, ease: 'none', duration: 0.75 },
    0
  );
  tl.to(
    '.manifesto-camera-layer',
    { scale: 1 + 0.2 * intensity, yPercent: -3 * intensity, ease: 'power1.in', duration: 0.25 },
    0.75
  );
  tl.to(
    '.manifesto-canvas-layer',
    { scale: 1 + 0.16 * intensity, ease: 'power1.in', duration: 0.25 },
    0.75
  );

  // ACT 1: "BEYOND THE SIGNAL."
  tl.to(
    '.manifesto-stage-1',
    { opacity: 0, y: -44, ease: 'power2.in', duration: 0.14 },
    0.2
  );

  // ACT 2: "Precision is not an accident. It is engineered."
  tl.to(
    '.manifesto-stage-2',
    { opacity: 1, y: 0, ease: 'power2.out', duration: 0.14 },
    0.3
  );
  tl.to(
    '.manifesto-stage-2',
    { opacity: 0, y: -42, ease: 'power2.in', duration: 0.13 },
    0.53
  );

  // ACT 3: "ARCHON Mastering Edition brings your mastering workflow into one unified instrument."
  tl.to(
    '.manifesto-stage-3',
    { opacity: 1, y: 0, ease: 'power2.out', duration: 0.14 },
    0.62
  );

  // ACT 4: Camera progression & handoff rail into Five Processing Dimensions
  tl.to(
    '.manifesto-stage-3',
    { y: -26, ease: 'power1.inOut', duration: 0.2 },
    0.78
  );
  tl.to(
    '.manifesto-dimensions-rail',
    { opacity: 1, y: 0, ease: 'power2.out', duration: 0.18 },
    0.78
  );
}
