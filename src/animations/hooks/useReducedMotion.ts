import { useMotionProfile } from '../engine';

/**
 * Reads prefers-reduced-motion from the unified ResponsiveMotionManager
 * without creating redundant MediaQueryList listeners.
 */
export function useReducedMotion(): boolean {
  return useMotionProfile().reducedMotion;
}
