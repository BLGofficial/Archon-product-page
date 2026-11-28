import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DESIGN_TOKENS } from '../../config/design-tokens';

let initialized = false;

/**
 * Registers GSAP plugins and sets conservative, predictable global defaults.
 * Safe to invoke multiple times; executes registration once.
 */
export function initGsap(): void {
  if (initialized) return;
  gsap.registerPlugin(ScrollTrigger);

  gsap.defaults({
    ease: DESIGN_TOKENS.motion.easeCinematic,
    duration: DESIGN_TOKENS.motion.durationBase,
  });

  ScrollTrigger.config({
    ignoreMobileResize: true,
  });

  initialized = true;
}

export function refreshScrollTriggers(): void {
  if (typeof window === 'undefined') return;
  ScrollTrigger.refresh();
}

export { gsap, ScrollTrigger };
