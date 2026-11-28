import { RefObject } from 'react';
import { gsap, initGsap } from '../gsap/config';
import { BandPreviewValues } from '../../visualizers/EQCurve/EQCurveVisualizer';

interface EQRevealTimelineOptions {
  sectionEl: HTMLElement;
  userInteractedRef: RefObject<boolean>;
  onBandPreviewUpdate: (values: BandPreviewValues | null) => void;
}

/**
 * 6-Step GSAP ScrollTrigger entrance sequence for Section 03 — ARCHON Parametric EQ:
 * 1. Reveal the EQ console panel
 * 2. Introduce the cyan spectral visualization
 * 3. Draw the gold frequency response curve across the logarithmic axis
 * 4. Reveal the five EQ control nodes sequentially
 * 5. Animate selected Band 4 through a controlled calibration sweep into 3.20 kHz / -1.5 dB
 * 6. Transition cleanly into the interactive demonstration deck
 */
export function buildEQRevealTimeline({
  sectionEl,
  userInteractedRef,
  onBandPreviewUpdate,
}: EQRevealTimelineOptions): gsap.core.Timeline {
  initGsap();

  const curveEl = sectionEl.querySelector<SVGPathElement>('.eq-curve-path');
  const curveLength = curveEl ? Math.ceil(curveEl.getTotalLength()) : 1200;

  // Initial concealed states
  gsap.set('.eq-console-shell', { opacity: 0, y: 28 });
  gsap.set('.eq-spectrum-layer', { opacity: 0, scaleY: 0.25, transformOrigin: 'bottom center' });
  gsap.set('.eq-node-group', { opacity: 0, scale: 0.4, transformOrigin: 'center center' });
  gsap.set('.eq-control-deck', { opacity: 0, y: 14 });
  gsap.set('.eq-interactive-badge', { opacity: 0 });

  if (curveEl) {
    gsap.set(curveEl, {
      strokeDasharray: curveLength,
      strokeDashoffset: curveLength,
    });
  }

  // Proxy object for Step 5 Band 4 sweep (cancelled instantly if user interacts)
  const bandProxy = { freq: 5200, gain: 2.2 };

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: sectionEl,
      start: 'top 72%',
      once: true,
    },
    defaults: { ease: 'power3.out' },
  });

  // Step 1: Reveal the EQ panel
  tl.to('.eq-console-shell', { opacity: 1, y: 0, duration: 0.7 }, 0);

  // Step 2: Introduce the cyan spectrum
  tl.to(
    '.eq-spectrum-layer',
    { opacity: 1, scaleY: 1, duration: 0.75, ease: 'power2.out' },
    0.22
  );

  // Step 3: Draw the gold response curve left-to-right
  if (curveEl) {
    tl.to(
      curveEl,
      {
        strokeDashoffset: 0,
        duration: 0.95,
        ease: 'power2.inOut',
        onComplete: () => {
          // Remove stroke-dasharray so live interactive dragging redraws cleanly
          gsap.set(curveEl, { clearProps: 'strokeDasharray,strokeDashoffset' });
        },
      },
      0.42
    );
  }

  // Step 4: Reveal the five control nodes
  tl.to(
    '.eq-node-group',
    {
      opacity: 1,
      scale: 1,
      duration: 0.42,
      stagger: 0.08,
      ease: 'back.out(1.6)',
      onComplete: () => {
        gsap.set('.eq-node-group', { clearProps: 'transform' });
      },
    },
    0.92
  );

  // Step 5: Animate selected Band 4 into its signature 3.20 kHz / -1.5 dB resting calibration
  tl.to(
    bandProxy,
    {
      freq: 3200,
      gain: -1.5,
      duration: 0.9,
      ease: 'power2.inOut',
      onStart: () => {
        if (!userInteractedRef.current) {
          onBandPreviewUpdate({ freq: bandProxy.freq, gain: bandProxy.gain });
        }
      },
      onUpdate: () => {
        if (!userInteractedRef.current) {
          onBandPreviewUpdate({
            freq: bandProxy.freq,
            gain: Math.round(bandProxy.gain * 10) / 10,
          });
        }
      },
      onComplete: () => {
        onBandPreviewUpdate(null);
      },
    },
    1.28
  );

  // Step 6: Transition into full interactive demonstration
  tl.to('.eq-control-deck', { opacity: 1, y: 0, duration: 0.55 }, 1.45);
  tl.to('.eq-interactive-badge', { opacity: 1, duration: 0.45 }, 1.65);

  return tl;
}
