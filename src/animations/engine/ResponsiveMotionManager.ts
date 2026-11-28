/**
 * ResponsiveMotionManager
 *
 * Single source of truth for viewport motion tier (desktop / tablet / mobile),
 * orientation / compact-height safeguards, and prefers-reduced-motion state.
 *
 * Motion Tiers:
 * - desktop (>= 1024px wide AND >= 620px tall): Full cinematic experience with pinned sections.
 * - tablet (768px..1023px wide AND >= 580px tall): Reduced pin durations, fewer simultaneous layers.
 * - mobile (< 768px wide OR < 580px tall compact landscape): Unpinned natural flow, lightweight posters.
 * - reducedMotion: All pinning, scrubbing, and continuous camera motion disabled deterministically.
 */

import { DESIGN_TOKENS } from '../../config/design-tokens';

export type MotionTier = 'desktop' | 'tablet' | 'mobile';

export interface MotionProfile {
  readonly tier: MotionTier;
  readonly isCompactLandscape: boolean;
  readonly reducedMotion: boolean;
  /** Whether pinned ScrollTrigger chapters are allowed in this profile */
  readonly allowPinning: boolean;
  /** Multiplier applied to desktop pin scroll distances (1.0 desktop, 0.62 tablet, 0 mobile) */
  readonly pinScale: number;
  /** Standard scrub smoothing value (seconds) for GSAP ScrollTrigger */
  readonly scrubSmoothness: number;
  /** Multiplier applied to camera scale/parallax offsets */
  readonly cameraIntensity: number;
  /** Whether secondary atmospheric parallax / simultaneous glow layers should animate */
  readonly allowSimultaneousLayers: boolean;
  /** Whether frame-addressable scroll-scrubbed video playback is active */
  readonly allowScrollScrubVideo: boolean;
  /** Standard reveal duration in seconds */
  readonly revealDuration: number;
}

export type MotionProfileListener = (profile: MotionProfile) => void;

const COMPACT_HEIGHT_MAX = 579;
const DESKTOP_MIN_HEIGHT = 620;

function computeViewportMetrics(width: number, height: number): {
  tier: MotionTier;
  isCompactLandscape: boolean;
} {
  const isCompactLandscape = height <= COMPACT_HEIGHT_MAX && width > height;

  // Short landscape phones (e.g. 844x390) must never run pinned desktop/tablet scenes
  if (width < DESIGN_TOKENS.breakpoints.tabletMin || height <= COMPACT_HEIGHT_MAX) {
    return { tier: 'mobile', isCompactLandscape };
  }

  if (width >= DESIGN_TOKENS.breakpoints.desktopMin && height >= DESKTOP_MIN_HEIGHT) {
    return { tier: 'desktop', isCompactLandscape: false };
  }

  return { tier: 'tablet', isCompactLandscape: false };
}

function buildProfile(
  tier: MotionTier,
  isCompactLandscape: boolean,
  reducedMotion: boolean
): MotionProfile {
  if (reducedMotion) {
    return {
      tier,
      isCompactLandscape,
      reducedMotion: true,
      allowPinning: false,
      pinScale: 0,
      scrubSmoothness: 0,
      cameraIntensity: 0,
      allowSimultaneousLayers: false,
      allowScrollScrubVideo: false,
      revealDuration: 0,
    };
  }

  switch (tier) {
    case 'desktop':
      return {
        tier: 'desktop',
        isCompactLandscape: false,
        reducedMotion: false,
        allowPinning: true,
        pinScale: 1,
        scrubSmoothness: 0.55,
        cameraIntensity: 1,
        allowSimultaneousLayers: true,
        allowScrollScrubVideo: true,
        revealDuration: 0.72,
      };
    case 'tablet':
      return {
        tier: 'tablet',
        isCompactLandscape: false,
        reducedMotion: false,
        allowPinning: true,
        pinScale: 0.62,
        scrubSmoothness: 0.35,
        cameraIntensity: 0.6,
        allowSimultaneousLayers: false,
        allowScrollScrubVideo: true,
        revealDuration: 0.56,
      };
    case 'mobile':
    default:
      return {
        tier: 'mobile',
        isCompactLandscape,
        reducedMotion: false,
        allowPinning: false,
        pinScale: 0,
        scrubSmoothness: 0,
        cameraIntensity: 0.28,
        allowSimultaneousLayers: false,
        allowScrollScrubVideo: false,
        revealDuration: 0.42,
      };
  }
}

export class ResponsiveMotionManager {
  private profile: MotionProfile;
  private listeners = new Set<MotionProfileListener>();
  private mounted = false;
  private resizeTimer = 0;

  private reducedMq: MediaQueryList | null = null;
  private desktopMq: MediaQueryList | null = null;
  private tabletMq: MediaQueryList | null = null;

  constructor() {
    this.profile = this.readCurrentProfile();
  }

  private readCurrentProfile(): MotionProfile {
    if (typeof window === 'undefined') {
      return buildProfile('desktop', false, false);
    }
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const { tier, isCompactLandscape } = computeViewportMetrics(
      window.innerWidth,
      window.innerHeight
    );
    return buildProfile(tier, isCompactLandscape, reduced);
  }

  private evaluateAndNotify = (): void => {
    const next = this.readCurrentProfile();
    if (
      next.tier === this.profile.tier &&
      next.isCompactLandscape === this.profile.isCompactLandscape &&
      next.reducedMotion === this.profile.reducedMotion
    ) {
      return;
    }
    this.profile = next;
    this.listeners.forEach((listener) => listener(this.profile));
  };

  private handleViewportShift = (): void => {
    if (typeof window === 'undefined') return;
    if (this.resizeTimer) {
      window.clearTimeout(this.resizeTimer);
    }
    this.resizeTimer = window.setTimeout(() => {
      this.resizeTimer = 0;
      this.evaluateAndNotify();
    }, 120);
  };

  public init(): void {
    if (this.mounted || typeof window === 'undefined' || !window.matchMedia) return;
    this.mounted = true;

    this.reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.desktopMq = window.matchMedia(`(min-width: ${DESIGN_TOKENS.breakpoints.desktopMin}px)`);
    this.tabletMq = window.matchMedia(`(min-width: ${DESIGN_TOKENS.breakpoints.tabletMin}px)`);

    this.reducedMq.addEventListener('change', this.evaluateAndNotify);
    this.desktopMq.addEventListener('change', this.evaluateAndNotify);
    this.tabletMq.addEventListener('change', this.evaluateAndNotify);

    window.addEventListener('resize', this.handleViewportShift, { passive: true });
    window.addEventListener('orientationchange', this.handleViewportShift, { passive: true });
    window.screen?.orientation?.addEventListener?.('change', this.handleViewportShift);

    this.evaluateAndNotify();
  }

  public getProfile(): MotionProfile {
    return this.profile;
  }

  public subscribe(listener: MotionProfileListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Scales a desktop pin distance percentage string (e.g. 240 -> "+=149%" on tablet).
   */
  public getScaledPinEnd(desktopPercent: number): string {
    const scaled = Math.max(50, Math.round(desktopPercent * this.profile.pinScale));
    return `+=${scaled}%`;
  }

  public destroy(): void {
    if (!this.mounted) return;
    this.mounted = false;

    if (this.resizeTimer) {
      window.clearTimeout(this.resizeTimer);
      this.resizeTimer = 0;
    }

    this.reducedMq?.removeEventListener('change', this.evaluateAndNotify);
    this.desktopMq?.removeEventListener('change', this.evaluateAndNotify);
    this.tabletMq?.removeEventListener('change', this.evaluateAndNotify);

    window.removeEventListener('resize', this.handleViewportShift);
    window.removeEventListener('orientationchange', this.handleViewportShift);
    window.screen?.orientation?.removeEventListener?.('change', this.handleViewportShift);

    this.reducedMq = null;
    this.desktopMq = null;
    this.tabletMq = null;
  }
}
