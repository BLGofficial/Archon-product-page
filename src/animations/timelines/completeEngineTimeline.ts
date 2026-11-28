import { gsap, initGsap } from '../gsap/config';
import { CameraMotionController, MotionProfile } from '../engine';

export interface CompleteEngineTimelineOptions {
  readonly sectionEl: HTMLElement;
  readonly profile: MotionProfile;
  readonly camera: CameraMotionController;
}

/**
 * GSAP ScrollTrigger choreography for Section 08 — ARCHON Complete Mastering Engine.
 * - Uses CameraMotionController for responsive scrubbed pull-back & atmospheric gold halo parallax
 * - Controlled entrance of the five-module workflow bar and Comparison bridge
 */
export function buildCompleteEngineTimeline({
  sectionEl,
  profile,
  camera,
}: CompleteEngineTimelineOptions): void {
  initGsap();

  if (profile.reducedMotion) return;

  const heroStage = sectionEl.querySelector<HTMLElement>('.ce-hero-stage');
  if (heroStage) {
    const heroFrame = heroStage.querySelector<HTMLElement>('.ce-hero-frame');
    if (heroFrame) {
      camera.applyPullBack({
        trigger: heroStage,
        target: heroFrame,
        profile,
        fromScale: 1.065,
        fromY: 26,
        fromOpacity: 0.72,
        start: 'top 86%',
        end: 'top 22%',
      });
    }

    const goldHalo = heroStage.querySelector<HTMLElement>('.ce-gold-halo');
    if (goldHalo) {
      camera.applyParallaxDrift({
        trigger: heroStage,
        target: goldHalo,
        profile,
        yPercentRange: [-8, 8],
        scaleRange: [0.92, 1.08],
        opacityRange: [0.45, 1],
      });
    }
  }

  // Reveal workflow bar & interactive module explorer
  gsap.fromTo(
    '.ce-workflow-bar',
    { opacity: 0, y: 20 },
    {
      opacity: 1,
      y: 0,
      duration: profile.revealDuration,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: '.ce-workflow-bar',
        start: 'top 84%',
        once: true,
      },
    }
  );

  // Reveal final frontal summary & transition bridge into Comparison
  gsap.fromTo(
    '.ce-comparison-bridge',
    { opacity: 0, y: 20 },
    {
      opacity: 1,
      y: 0,
      duration: Math.max(0.45, profile.revealDuration * 0.9),
      ease: 'power3.out',
      scrollTrigger: {
        trigger: '.ce-comparison-bridge',
        start: 'top 88%',
        once: true,
      },
    }
  );
}
