import { DESIGN_TOKENS } from '../../config/design-tokens';

export const TRANSITION_PRESETS = {
  fadeReveal: {
    opacity: 0,
    y: 16,
    duration: DESIGN_TOKENS.motion.durationBase,
    ease: DESIGN_TOKENS.motion.easeCinematic,
  },
  subtleScale: {
    opacity: 0,
    scale: 0.985,
    duration: DESIGN_TOKENS.motion.durationSlow,
    ease: DESIGN_TOKENS.motion.easeStandard,
  },
  scrollTriggerDefaults: {
    start: 'top 85%',
    once: true,
  },
} as const;
