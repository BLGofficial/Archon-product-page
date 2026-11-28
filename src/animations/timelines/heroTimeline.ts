import { gsap, initGsap } from '../gsap/config';
import {
  MotionProfile,
  ResponsiveMotionManager,
  ScrollProgressManager,
} from '../engine';

/**
 * 7-step cinematic opening sequence for the ARCHON Hero.
 * Animates strictly compositor-only properties (opacity, transform).
 * Durations adapt subtly to the active MotionProfile (desktop/tablet/mobile).
 */
export function buildHeroEntranceTimeline(profile?: MotionProfile): gsap.core.Timeline {
  initGsap();

  const speedScale = profile?.tier === 'mobile' ? 0.72 : profile?.tier === 'tablet' ? 0.86 : 1;

  const tl = gsap.timeline({
    defaults: { ease: 'power3.out' },
  });

  // If browser refreshed mid-page, settle hero entrance immediately instead of concealing behind curtain
  if (typeof window !== 'undefined' && window.scrollY > 120) {
    gsap.set('.hero-curtain', { opacity: 0 });
    gsap.set('.hero-chamber-layer', { opacity: 1, scale: 1 });
    gsap.set('.hero-illumination', { opacity: 1, scale: 1 });
    gsap.set('.hero-emblem', { opacity: 1, y: 0 });
    gsap.set('.hero-wordmark-mask', { yPercent: 0, opacity: 1 });
    gsap.set('.hero-subtitle-mask', { yPercent: 0, opacity: 1 });
    gsap.set('.hero-identity', { opacity: 1, y: 0 });
    gsap.set('.hero-cta-group', { opacity: 1, y: 0 });
    gsap.set('.hero-scroll-cue', { opacity: 1, y: 0 });
    return tl;
  }

  // Initial concealed states
  gsap.set('.hero-curtain', { opacity: 1 });
  gsap.set('.hero-chamber-layer', { opacity: 0, scale: 1.05 });
  gsap.set('.hero-illumination', { opacity: 0, scale: 0.88 });
  gsap.set('.hero-emblem', { opacity: 0, y: 12 });
  gsap.set('.hero-wordmark-mask', { yPercent: 112, opacity: 0 });
  gsap.set('.hero-subtitle-mask', { yPercent: 105, opacity: 0 });
  gsap.set('.hero-identity', { opacity: 0, y: 10 });
  gsap.set('.hero-cta-group', { opacity: 0, y: 16 });
  gsap.set('.hero-scroll-cue', { opacity: 0, y: 10 });

  tl
    .to('.hero-curtain', { opacity: 0, duration: 0.75 * speedScale, ease: 'power2.inOut' }, 0.1 * speedScale)
    .to('.hero-chamber-layer', { opacity: 1, scale: 1, duration: 1.3 * speedScale, ease: 'power2.out' }, 0.16 * speedScale)
    .to('.hero-illumination', { opacity: 1, scale: 1, duration: 1.1 * speedScale, ease: 'power2.out' }, 0.42 * speedScale)
    .to('.hero-emblem', { opacity: 1, y: 0, duration: 0.62 * speedScale }, 0.64 * speedScale)
    .to('.hero-wordmark-mask', { yPercent: 0, opacity: 1, duration: 0.85 * speedScale, ease: 'power4.out' }, 0.74 * speedScale)
    .to('.hero-subtitle-mask', { yPercent: 0, opacity: 1, duration: 0.68 * speedScale }, 1.0 * speedScale)
    .to('.hero-identity', { opacity: 1, y: 0, duration: 0.62 * speedScale }, 1.12 * speedScale)
    .to('.hero-cta-group', { opacity: 1, y: 0, duration: 0.65 * speedScale }, 1.26 * speedScale)
    .to('.hero-scroll-cue', { opacity: 1, y: 0, duration: 0.56 * speedScale }, 1.44 * speedScale);

  return tl;
}

export interface HeroScrollTransitionOptions {
  readonly sectionEl: HTMLElement;
  readonly pinEl: HTMLElement;
  readonly profile: MotionProfile;
  readonly responsive: ResponsiveMotionManager;
  readonly progress: ScrollProgressManager;
}

/**
 * Reversible, smoothly scrubbed pinned Hero-to-Sound-Matter scroll transition.
 * - Desktop: Full pin (+=135%) with multi-layer atmospheric shift.
 * - Tablet: Reduced pin duration (+=84%) and fewer simultaneous glow layers.
 * - Mobile / Reduced Motion: Unpinned natural flow.
 */
export function buildHeroScrollTransition({
  sectionEl,
  pinEl,
  profile,
  responsive,
  progress,
}: HeroScrollTransitionOptions): gsap.core.Timeline | null {
  initGsap();

  if (profile.reducedMotion || !profile.allowPinning) {
    gsap.set('.hero-next-bridge', { opacity: 0 });
    return null;
  }

  const intensity = profile.cameraIntensity;
  const scrubTl = gsap.timeline({
    scrollTrigger: {
      id: 'archon-pin-hero',
      trigger: sectionEl,
      start: 'top top',
      end: responsive.getScaledPinEnd(135),
      pin: pinEl,
      scrub: profile.scrubSmoothness,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        progress.publishPinnedProgress('hero', self.progress, self.direction < 0 ? -1 : 1);
      },
    },
  });

  scrubTl.to(
    '.hero-chamber-zoom',
    { scale: 1 + 0.18 * intensity, opacity: 0.45, ease: 'none', duration: 1 },
    0
  );

  scrubTl.to(
    '.hero-illumination-scroll',
    { yPercent: -14 * intensity, scale: 1 + 0.2 * intensity, opacity: 0.35, ease: 'none', duration: 1 },
    0
  );

  // Secondary atmospheric cyan glow layer animates on desktop only (fewer simultaneous layers on tablet)
  if (profile.allowSimultaneousLayers) {
    scrubTl.fromTo(
      '.hero-matter-glow',
      { opacity: 0, yPercent: 18 },
      { opacity: 1, yPercent: 0, ease: 'none', duration: 0.75 },
      0.25
    );
  }

  scrubTl.to(
    '.hero-scroll-cue-exit',
    { opacity: 0, y: -12, ease: 'none', duration: 0.25 },
    0
  );

  scrubTl.to(
    '.hero-foreground-stack',
    { y: -96 * intensity, opacity: 0.08, ease: 'none', duration: 0.82 },
    0.06
  );

  scrubTl.fromTo(
    '.hero-next-bridge',
    { opacity: 0, y: 34 * intensity },
    { opacity: 1, y: 0, ease: 'none', duration: 0.45 },
    0.55
  );

  return scrubTl;
}
