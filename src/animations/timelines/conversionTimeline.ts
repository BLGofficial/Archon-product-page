import { gsap, initGsap } from '../gsap/config';
import { CameraMotionController, MotionProfile } from '../engine';

export interface ConversionTimelineOptions {
  readonly sectionEl: HTMLElement;
  readonly profile: MotionProfile;
  readonly camera: CameraMotionController;
}

/**
 * GSAP ScrollTrigger choreography for Section 11 — ARCHON Product Conversion.
 *
 * Sequence:
 * 1. ARCHON wordmark & XYP3RN Tech emblem reveal
 * 2. Slow responsive camera pull-back & gold illumination via CameraMotionController
 * 3. Commercial offer card & Primary CTA entrance
 */
export function buildConversionTimeline({
  sectionEl,
  profile,
  camera,
}: ConversionTimelineOptions): void {
  initGsap();

  if (profile.reducedMotion) return;

  // 1. ARCHON wordmark & XYP3RN Tech emblem reveal
  const wordmarkItems = sectionEl.querySelectorAll('.conv-wordmark-item');
  if (wordmarkItems.length > 0) {
    gsap.fromTo(
      wordmarkItems,
      { opacity: 0, y: 20 },
      {
        opacity: 1,
        y: 0,
        duration: profile.revealDuration,
        stagger: 0.09,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: sectionEl.querySelector('.conv-wordmark-reveal') ?? sectionEl,
          start: 'top 84%',
          once: true,
        },
      }
    );
  }

  // 2. Slow camera pull-back & gold product illumination
  const productStage = sectionEl.querySelector<HTMLElement>('.conv-product-stage');
  if (productStage) {
    const productFrame = productStage.querySelector<HTMLElement>('.conv-product-frame');
    if (productFrame) {
      camera.applyPullBack({
        trigger: productStage,
        target: productFrame,
        profile,
        fromScale: 1.075,
        fromY: 26,
        fromOpacity: 0.72,
        start: 'top 88%',
        end: 'top 24%',
      });
    }

    const goldHalo = productStage.querySelector<HTMLElement>('.conv-gold-illumination');
    if (goldHalo) {
      camera.applyParallaxDrift({
        trigger: productStage,
        target: goldHalo,
        profile,
        yPercentRange: [-6, 6],
        scaleRange: [0.86, 1.08],
        opacityRange: [0.32, 1],
      });
    }

    const specularSweep = productStage.querySelector<HTMLElement>('.conv-specular-sweep');
    if (specularSweep && profile.tier !== 'mobile') {
      gsap.fromTo(
        specularSweep,
        { xPercent: -45, opacity: 0 },
        {
          xPercent: 45,
          opacity: 0.85,
          duration: 1.25,
          ease: 'power2.inOut',
          scrollTrigger: {
            trigger: productStage,
            start: 'top 76%',
            once: true,
          },
        }
      );
    }
  }

  // 3. Commercial offer card & Primary CTA entrance
  const offerPanel = sectionEl.querySelector<HTMLElement>('.conv-offer-panel');
  if (offerPanel) {
    gsap.fromTo(
      offerPanel,
      { opacity: 0, y: 24 },
      {
        opacity: 1,
        y: 0,
        duration: profile.revealDuration,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: offerPanel,
          start: 'top 84%',
          once: true,
        },
      }
    );
  }

  const ctaBlocks = sectionEl.querySelectorAll('.conv-cta-entrance');
  if (ctaBlocks.length > 0) {
    gsap.fromTo(
      ctaBlocks,
      { opacity: 0, y: 14 },
      {
        opacity: 1,
        y: 0,
        duration: Math.max(0.42, profile.revealDuration * 0.85),
        stagger: 0.08,
        delay: 0.12,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: offerPanel ?? sectionEl,
          start: 'top 80%',
          once: true,
        },
      }
    );
  }
}
