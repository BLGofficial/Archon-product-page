import { RefObject } from 'react';
import { gsap, initGsap } from '../gsap/config';
import { DEFAULT_DYNAMICS_PARAMS } from '../../visualizers/CompressorCurve/dynamicsMath';

interface DynamicsRevealTimelineOptions {
  sectionEl: HTMLElement;
  userInteractedRef: RefObject<boolean>;
  onThresholdPreviewUpdate: (thresholdDb: number | null) => void;
}

/**
 * 6-Step GSAP ScrollTrigger sequence for Section 04 — ARCHON Dynamics / Compressor:
 * 1. Reveal the compressor graph shell
 * 2. Draw the 1:1 unity transfer reference line
 * 3. Introduce the compressed gold transfer curve & gain-reduction delta zone
 * 4. Animate the threshold point down into its calibrated mastering position (-18.0 dB)
 * 5. Reveal the Input / GR / Output vertical meter bank
 * 6. Transition into the complete interactive Dynamics control deck
 */
export function buildDynamicsRevealTimeline({
  sectionEl,
  userInteractedRef,
  onThresholdPreviewUpdate,
}: DynamicsRevealTimelineOptions): gsap.core.Timeline {
  initGsap();

  const unityLine = sectionEl.querySelector<SVGLineElement>('.dyn-unity-line');
  const transferCurve = sectionEl.querySelector<SVGPathElement>('.dyn-transfer-curve');

  const unityLength = unityLine ? Math.ceil(unityLine.getTotalLength()) : 620;
  const curveLength = transferCurve ? Math.ceil(transferCurve.getTotalLength()) : 760;

  // Initial concealed states
  gsap.set('.dyn-console-shell', { opacity: 0, y: 28 });
  gsap.set('.dyn-gr-area', { opacity: 0 });
  gsap.set('.dyn-threshold-node', { opacity: 0, scale: 0.45, transformOrigin: 'center center' });
  gsap.set('.dyn-meters-bank', { opacity: 0, x: 18 });
  gsap.set('.dyn-control-deck', { opacity: 0, y: 14 });
  gsap.set('.dyn-interactive-badge', { opacity: 0 });

  if (unityLine) {
    gsap.set(unityLine, {
      strokeDasharray: unityLength,
      strokeDashoffset: unityLength,
    });
  }
  if (transferCurve) {
    gsap.set(transferCurve, {
      strokeDasharray: curveLength,
      strokeDashoffset: curveLength,
    });
  }

  const thresholdProxy = { value: -6.0 };

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: sectionEl,
      start: 'top 72%',
      once: true,
    },
    defaults: { ease: 'power3.out' },
  });

  // Step 1: Reveal the compressor graph
  tl.to('.dyn-console-shell', { opacity: 1, y: 0, duration: 0.68 }, 0);

  // Step 2: Draw the unity transfer line
  if (unityLine) {
    tl.to(
      unityLine,
      {
        strokeDashoffset: 0,
        duration: 0.72,
        ease: 'power2.inOut',
        onComplete: () => {
          gsap.set(unityLine, { clearProps: 'strokeDasharray,strokeDashoffset' });
        },
      },
      0.24
    );
  }

  // Step 3: Introduce the compressed transfer curve & GR area
  if (transferCurve) {
    tl.to(
      transferCurve,
      {
        strokeDashoffset: 0,
        duration: 0.86,
        ease: 'power2.inOut',
        onComplete: () => {
          gsap.set(transferCurve, { clearProps: 'strokeDasharray,strokeDashoffset' });
        },
      },
      0.56
    );
  }
  tl.to('.dyn-gr-area', { opacity: 1, duration: 0.6 }, 0.82);

  // Step 4: Reveal & animate the threshold point across a subtle mastering calibration sweep
  tl.to(
    '.dyn-threshold-node',
    {
      opacity: 1,
      scale: 1,
      duration: 0.45,
      ease: 'back.out(1.6)',
      onComplete: () => {
        gsap.set('.dyn-threshold-node', { clearProps: 'transform' });
      },
    },
    0.95
  );

  tl.to(
    thresholdProxy,
    {
      value: DEFAULT_DYNAMICS_PARAMS.threshold,
      duration: 0.85,
      ease: 'power2.inOut',
      onStart: () => {
        if (!userInteractedRef.current) {
          onThresholdPreviewUpdate(thresholdProxy.value);
        }
      },
      onUpdate: () => {
        if (!userInteractedRef.current) {
          onThresholdPreviewUpdate(Math.round(thresholdProxy.value * 10) / 10);
        }
      },
      onComplete: () => {
        onThresholdPreviewUpdate(null);
      },
    },
    1.15
  );

  // Step 5: Reveal the gain-reduction & I/O meters
  tl.to('.dyn-meters-bank', { opacity: 1, x: 0, duration: 0.6 }, 1.25);

  // Step 6: Transition into complete Dynamics module deck
  tl.to('.dyn-control-deck', { opacity: 1, y: 0, duration: 0.55 }, 1.48);
  tl.to('.dyn-interactive-badge', { opacity: 1, duration: 0.45 }, 1.66);

  return tl;
}
