/**
 * CameraMotionController
 *
 * Standardized, GPU-composited camera choreography helpers for ARCHON SCROLLCRAFT.
 * - Strictly animates compositor properties (transform, opacity) to prevent layout shifts.
 * - Automatically scales intensity using ResponsiveMotionManager's MotionProfile
 *   (full on desktop, restrained on tablet, subtle on mobile, disabled under reduced-motion).
 */

import { gsap } from '../gsap/config';
import { MotionProfile } from './ResponsiveMotionManager';

export interface CameraPullBackOptions {
  readonly trigger: HTMLElement;
  readonly target: gsap.TweenTarget;
  readonly profile: MotionProfile;
  readonly fromScale?: number;
  readonly fromY?: number;
  readonly fromOpacity?: number;
  readonly start?: string;
  readonly end?: string;
}

export interface CameraParallaxOptions {
  readonly trigger: HTMLElement;
  readonly target: gsap.TweenTarget;
  readonly profile: MotionProfile;
  readonly yPercentRange?: [number, number];
  readonly scaleRange?: [number, number];
  readonly opacityRange?: [number, number];
}

export class CameraMotionController {
  /**
   * Scrubbed slow camera pull-back settling into a crisp frontal presentation.
   * Used on major product reveals (Complete Engine, Conversion showcase).
   */
  public applyPullBack({
    trigger,
    target,
    profile,
    fromScale = 1.07,
    fromY = 26,
    fromOpacity = 0.72,
    start = 'top 88%',
    end = 'top 24%',
  }: CameraPullBackOptions): gsap.core.Tween | null {
    if (profile.reducedMotion) return null;

    const intensity = profile.cameraIntensity;
    const scaledFromScale = 1 + (fromScale - 1) * intensity;
    const scaledFromY = Math.round(fromY * intensity);

    // On mobile (scrubSmoothness === 0), run a crisp once-only reveal instead of scrubbed pull-back
    if (profile.tier === 'mobile') {
      return gsap.fromTo(
        target,
        { scale: scaledFromScale, y: scaledFromY, opacity: 0.85 },
        {
          scale: 1,
          y: 0,
          opacity: 1,
          duration: profile.revealDuration,
          ease: 'power3.out',
          scrollTrigger: {
            trigger,
            start: 'top 86%',
            once: true,
          },
        }
      );
    }

    return gsap.fromTo(
      target,
      { scale: scaledFromScale, y: scaledFromY, opacity: fromOpacity },
      {
        scale: 1,
        y: 0,
        opacity: 1,
        ease: 'none',
        scrollTrigger: {
          trigger,
          start,
          end,
          scrub: profile.scrubSmoothness,
          invalidateOnRefresh: true,
        },
      }
    );
  }

  /**
   * Subtle atmospheric parallax drift for gold & cyan environmental illumination planes.
   * Disabled automatically on mobile and reduced-motion to preserve GPU budget.
   */
  public applyParallaxDrift({
    trigger,
    target,
    profile,
    yPercentRange = [-8, 8],
    scaleRange = [0.9, 1.08],
    opacityRange = [0.4, 1],
  }: CameraParallaxOptions): gsap.core.Tween | null {
    if (profile.reducedMotion || !profile.allowSimultaneousLayers) return null;

    const intensity = profile.cameraIntensity;
    const startY = yPercentRange[0] * intensity;
    const endY = yPercentRange[1] * intensity;

    return gsap.fromTo(
      target,
      { yPercent: startY, scale: scaleRange[0], opacity: opacityRange[0] },
      {
        yPercent: endY,
        scale: scaleRange[1],
        opacity: opacityRange[1],
        ease: 'none',
        scrollTrigger: {
          trigger,
          start: 'top bottom',
          end: 'bottom top',
          scrub: Math.max(0.45, profile.scrubSmoothness),
          invalidateOnRefresh: true,
        },
      }
    );
  }
}
