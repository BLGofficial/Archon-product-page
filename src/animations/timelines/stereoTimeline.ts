import { RefObject } from 'react';
import { gsap, initGsap } from '../gsap/config';
import { DEFAULT_STEREO_PARAMS } from '../../visualizers/StereoVectorscope/stereoMath';

export interface StereoRevealState {
  signalReveal: number; // 0..1 cyan particle field emergence
  widthPreview: number | null; // optional deterministic width expansion showcase
}

interface StereoTimelineOptions {
  sectionEl: HTMLElement;
  userInteractedRef: RefObject<boolean>;
  onRevealStateUpdate: (state: StereoRevealState) => void;
}

/**
 * 6-Step GSAP ScrollTrigger sequence for Section 06 — ARCHON Stereo Imaging:
 * 1. Reveal the central vectorscope container with geometric stability
 * 2. Introduce the cyan particle-based signal structure
 * 3. Expand the stereo field (Narrow -> Wide -> Centered equilibrium)
 * 4. Animate the correlation meter bar into focus
 * 5. Reveal the surrounding Left (Width/Pan/Space) and Right (4-Band) controls
 * 6. Reveal the Limiter / Loudness transition bridge
 */
export function buildStereoRevealTimeline({
  sectionEl,
  userInteractedRef,
  onRevealStateUpdate,
}: StereoTimelineOptions): gsap.core.Timeline {
  initGsap();

  const proxy = {
    signalReveal: 0,
    width: 24,
  };

  const emit = (useWidthPreview: boolean) => {
    if (userInteractedRef.current) return;
    onRevealStateUpdate({
      signalReveal: proxy.signalReveal,
      widthPreview: useWidthPreview ? Math.round(proxy.width) : null,
    });
  };

  gsap.set('.stereo-console-shell', { opacity: 0, y: 26 });
  gsap.set('.stereo-correlation-panel', { opacity: 0, y: 12 });
  gsap.set('.stereo-controls-left', { opacity: 0, x: -16 });
  gsap.set('.stereo-controls-right', { opacity: 0, x: 16 });
  gsap.set('.stereo-limiter-bridge', { opacity: 0, y: 16 });

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: sectionEl,
      start: 'top 72%',
      once: true,
    },
    defaults: { ease: 'power3.out' },
  });

  // Step 1: Reveal central vectorscope shell
  tl.to('.stereo-console-shell', { opacity: 1, y: 0, duration: 0.65 }, 0);

  // Step 2: Introduce cyan particle signal structure
  tl.to(
    proxy,
    {
      signalReveal: 1,
      duration: 0.7,
      ease: 'power2.out',
      onUpdate: () => emit(true),
    },
    0.25
  );

  // Step 3: Expand stereo field (Narrow -> Wide -> Centered)
  tl.to(
    proxy,
    {
      width: 164,
      duration: 0.85,
      ease: 'power2.inOut',
      onUpdate: () => emit(true),
    },
    0.72
  );
  tl.to(
    proxy,
    {
      width: DEFAULT_STEREO_PARAMS.width,
      duration: 0.68,
      ease: 'power2.out',
      onUpdate: () => emit(true),
      onComplete: () => emit(false),
    },
    1.62
  );

  // Step 4: Reveal and animate correlation meter
  tl.to('.stereo-correlation-panel', { opacity: 1, y: 0, duration: 0.55 }, 0.92);

  // Step 5: Reveal surrounding Left & Right hardware control columns
  tl.to('.stereo-controls-left', { opacity: 1, x: 0, duration: 0.58 }, 1.2);
  tl.to('.stereo-controls-right', { opacity: 1, x: 0, duration: 0.58 }, 1.28);

  // Step 6: Reveal transition bridge to Limiter / Loudness
  tl.to('.stereo-limiter-bridge', { opacity: 1, y: 0, duration: 0.55 }, 1.75);

  return tl;
}
