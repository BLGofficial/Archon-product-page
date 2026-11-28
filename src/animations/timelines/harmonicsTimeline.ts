import { RefObject } from 'react';
import { gsap, initGsap } from '../gsap/config';
import { HarmonicMode } from '../../visualizers/HarmonicSpectrum/harmonicsMath';

export interface HarmonicsRevealState {
  fundamentalReveal: number; // 0..1
  harmonicsReveal: number; // 0..1
  colorMix: number; // 0..1 (0 = monochrome gold, 1 = full spectral palette)
  distributionReveal: number; // 0..1
}

interface HarmonicsTimelineOptions {
  sectionEl: HTMLElement;
  userInteractedRef: RefObject<boolean>;
  onRevealStateUpdate: (state: HarmonicsRevealState) => void;
  onModeShowcaseChange: (mode: HarmonicMode) => void;
}

/**
 * 6-Step Deterministic GSAP ScrollTrigger sequence for Section 05 — ARCHON Harmonics:
 * 1. Reveal the fundamental frequency (f0) and saturation console
 * 2. Generate harmonic overtone components (H2..H12)
 * 3. Introduce spectral color representation across overtones
 * 4. Transition deterministically through Tape -> Tube -> Transistor -> Tape visual modes
 * 5. Expand the complete harmonic frequency distribution strip
 * 6. Reveal the Stereo Imaging transition bridge
 */
export function buildHarmonicsRevealTimeline({
  sectionEl,
  userInteractedRef,
  onRevealStateUpdate,
  onModeShowcaseChange,
}: HarmonicsTimelineOptions): gsap.core.Timeline {
  initGsap();

  const stateProxy: HarmonicsRevealState = {
    fundamentalReveal: 0,
    harmonicsReveal: 0,
    colorMix: 0,
    distributionReveal: 0,
  };

  const emitState = () => {
    onRevealStateUpdate({ ...stateProxy });
  };

  gsap.set('.harm-console-shell', { opacity: 0, y: 26 });
  gsap.set('.harm-control-deck', { opacity: 0, y: 14 });
  gsap.set('.harm-stereo-bridge', { opacity: 0, y: 18 });

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: sectionEl,
      start: 'top 72%',
      once: true,
    },
    defaults: { ease: 'power3.out' },
  });

  // Step 1: Reveal console & fundamental frequency f0
  tl.to('.harm-console-shell', { opacity: 1, y: 0, duration: 0.65 }, 0);
  tl.to(
    stateProxy,
    {
      fundamentalReveal: 1,
      duration: 0.55,
      ease: 'power2.out',
      onUpdate: emitState,
    },
    0.2
  );

  // Step 2: Generate harmonic components H2..H12
  tl.to(
    stateProxy,
    {
      harmonicsReveal: 1,
      duration: 0.72,
      ease: 'power2.out',
      onUpdate: emitState,
    },
    0.58
  );

  // Step 3: Introduce spectral color representation
  tl.to(
    stateProxy,
    {
      colorMix: 1,
      duration: 0.65,
      ease: 'power2.inOut',
      onUpdate: emitState,
    },
    1.08
  );

  // Step 4: Deterministic showcase transition across Tape -> Tube -> Transistor -> Tape
  tl.call(
    () => {
      if (!userInteractedRef.current) onModeShowcaseChange('Tube');
    },
    [],
    1.55
  );
  tl.call(
    () => {
      if (!userInteractedRef.current) onModeShowcaseChange('Transistor');
    },
    [],
    2.15
  );
  tl.call(
    () => {
      if (!userInteractedRef.current) onModeShowcaseChange('Tape');
    },
    [],
    2.75
  );

  // Step 5: Expand complete harmonic frequency distribution & control deck
  tl.to(
    stateProxy,
    {
      distributionReveal: 1,
      duration: 0.65,
      ease: 'power2.out',
      onUpdate: emitState,
    },
    1.52
  );
  tl.to('.harm-control-deck', { opacity: 1, y: 0, duration: 0.55 }, 1.65);

  // Step 6: Reveal transition bridge into Stereo Imaging
  tl.to('.harm-stereo-bridge', { opacity: 1, y: 0, duration: 0.55 }, 2.1);

  return tl;
}
