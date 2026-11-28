/**
 * ScrollController
 *
 * Single authoritative global scroll runtime for ARCHON SCROLLCRAFT.
 * - Integrates Lenis with GSAP ticker + ScrollTrigger without competing smooth-scroll loops.
 * - Automatically disables Lenis inertia under prefers-reduced-motion or on touch-first mobile.
 * - Provides deterministic anchor navigation across pinned ScrollTrigger sections, fast scrolls,
 *   and reverse scrolls.
 */

import Lenis from 'lenis';
import { gsap, initGsap, ScrollTrigger } from '../gsap/config';
import { OBSERVED_SECTION_IDS, SectionId } from '../../app/routes';
import { MotionProfile, ResponsiveMotionManager } from './ResponsiveMotionManager';

export interface ScrollStateSnapshot {
  readonly scrollY: number;
  readonly maxScroll: number;
  readonly progress: number;
  readonly direction: 1 | -1;
  readonly velocity: number;
}

export type ScrollFrameListener = (snapshot: ScrollStateSnapshot) => void;

export interface ScrollToSectionOptions {
  readonly immediate?: boolean;
  readonly duration?: number;
  readonly updateHash?: boolean;
}

const HEADER_OFFSET_PX = 76;

export class ScrollController {
  private readonly responsiveManager: ResponsiveMotionManager;
  private lenis: Lenis | null = null;
  private tickerCallback: ((time: number) => void) | null = null;
  private lenisScrollCallback: (() => void) | null = null;
  private unsubscribeResponsive: (() => void) | null = null;
  private resizeObserver: ResizeObserver | null = null;

  private listeners = new Set<ScrollFrameListener>();
  private rafId = 0;
  private refreshTimer = 0;
  private anchorRetryTimer = 0;
  private mounted = false;

  private lastScrollY = 0;
  private lastTimestamp = 0;
  private lastDirection: 1 | -1 = 1;
  private snapshot: ScrollStateSnapshot = {
    scrollY: 0,
    maxScroll: 0,
    progress: 0,
    direction: 1,
    velocity: 0,
  };

  constructor(responsiveManager: ResponsiveMotionManager) {
    this.responsiveManager = responsiveManager;
  }

  public init(): void {
    if (this.mounted || typeof window === 'undefined') return;
    this.mounted = true;
    initGsap();

    this.lastScrollY = window.scrollY;
    this.lastTimestamp = performance.now();

    this.syncLenisForProfile(this.responsiveManager.getProfile());
    this.unsubscribeResponsive = this.responsiveManager.subscribe((profile) => {
      this.syncLenisForProfile(profile);
      this.scheduleRefresh(120);
    });

    window.addEventListener('scroll', this.scheduleMeasure, { passive: true });
    window.addEventListener('resize', this.handleResize, { passive: true });
    window.addEventListener('orientationchange', this.handleOrientationChange, { passive: true });

    if ('ResizeObserver' in window && document.body) {
      this.resizeObserver = new ResizeObserver(() => {
        this.scheduleMeasure();
      });
      this.resizeObserver.observe(document.body);
    }

    this.measureAndBroadcast();
    this.handleInitialHash();
  }

  private syncLenisForProfile(profile: MotionProfile): void {
    // Use Lenis smooth wheel on non-reduced desktop & tablet; keep mobile native touch crisp
    const shouldEnableLenis = !profile.reducedMotion && profile.tier !== 'mobile';

    if (!shouldEnableLenis) {
      this.destroyLenis();
      return;
    }

    if (this.lenis) return;

    const lenis = new Lenis({
      duration: profile.tier === 'desktop' ? 1.0 : 0.85,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.25,
    });

    this.lenis = lenis;
    this.lenisScrollCallback = () => {
      ScrollTrigger.update();
      this.scheduleMeasure();
    };
    lenis.on('scroll', this.lenisScrollCallback);

    this.tickerCallback = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(this.tickerCallback);
    gsap.ticker.lagSmoothing(0);
  }

  private destroyLenis(): void {
    if (this.tickerCallback) {
      gsap.ticker.remove(this.tickerCallback);
      this.tickerCallback = null;
    }
    if (this.lenis) {
      if (this.lenisScrollCallback) {
        this.lenis.off('scroll', this.lenisScrollCallback);
        this.lenisScrollCallback = null;
      }
      this.lenis.destroy();
      this.lenis = null;
    }
  }

  private handleResize = (): void => {
    this.scheduleMeasure();
    this.scheduleRefresh(180);
  };

  private handleOrientationChange = (): void => {
    this.scheduleMeasure();
    this.scheduleRefresh(240);
  };

  private getHeaderOffset(): number {
    if (typeof window === 'undefined') return HEADER_OFFSET_PX;
    const raw = window.getComputedStyle(document.documentElement).getPropertyValue('--header-height');
    const parsed = Number.parseFloat(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : HEADER_OFFSET_PX;
  }

  private scheduleMeasure = (): void => {
    if (this.rafId !== 0 || typeof window === 'undefined') return;
    this.rafId = window.requestAnimationFrame(this.measureAndBroadcast);
  };

  private measureAndBroadcast = (): void => {
    this.rafId = 0;
    if (typeof window === 'undefined') return;

    const now = performance.now();
    const scrollY = window.scrollY;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const progress = maxScroll > 0 ? Math.min(1, Math.max(0, scrollY / maxScroll)) : 0;

    const deltaY = scrollY - this.lastScrollY;
    const dt = Math.max(1, now - this.lastTimestamp);
    if (Math.abs(deltaY) > 0.5) {
      this.lastDirection = deltaY > 0 ? 1 : -1;
    }
    const velocity = deltaY / dt;

    this.lastScrollY = scrollY;
    this.lastTimestamp = now;

    this.snapshot = {
      scrollY,
      maxScroll,
      progress,
      direction: this.lastDirection,
      velocity,
    };

    this.listeners.forEach((listener) => listener(this.snapshot));
  };

  private handleInitialHash(): void {
    if (typeof window === 'undefined') return;
    const rawHash = window.location.hash.replace(/^#/, '') as SectionId;
    if (!rawHash || !OBSERVED_SECTION_IDS.includes(rawHash)) return;

    window.setTimeout(() => {
      this.scrollToSection(rawHash, { immediate: this.responsiveManager.getProfile().reducedMotion, updateHash: false });
    }, 240);
  }

  public getSnapshot(): ScrollStateSnapshot {
    return this.snapshot;
  }

  public subscribe(listener: ScrollFrameListener): () => void {
    this.listeners.add(listener);
    listener(this.snapshot);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public scheduleRefresh(delayMs = 120): void {
    if (typeof window === 'undefined') return;
    if (this.refreshTimer) {
      window.clearTimeout(this.refreshTimer);
    }
    this.refreshTimer = window.setTimeout(() => {
      this.refreshTimer = 0;
      ScrollTrigger.refresh();
      this.scheduleMeasure();
    }, delayMs);
  }

  /**
   * Deterministic anchor navigation synchronized with Lenis, GSAP ScrollTrigger pins,
   * and prefers-reduced-motion.
   */
  public scrollToSection(id: SectionId, options: ScrollToSectionOptions = {}): void {
    if (typeof window === 'undefined') return;
    if (this.anchorRetryTimer) {
      window.clearTimeout(this.anchorRetryTimer);
      this.anchorRetryTimer = 0;
    }
    const target = document.getElementById(id);
    if (!target) {
      this.anchorRetryTimer = window.setTimeout(() => {
        this.anchorRetryTimer = 0;
        const retryTarget = document.getElementById(id);
        if (retryTarget) {
          this.scrollToSection(id, options);
        }
      }, 180);
      return;
    }

    const profile = this.responsiveManager.getProfile();
    const immediate = options.immediate ?? profile.reducedMotion;
    const headerOffset = this.getHeaderOffset();
    const offset = id === 'hero' ? 0 : -headerOffset;

    if (this.lenis && !immediate) {
      this.lenis.scrollTo(target, {
        offset,
        duration: options.duration ?? 0.95,
        force: true,
        onComplete: () => {
          ScrollTrigger.update();
          this.scheduleMeasure();
        },
      });
    } else {
      const top =
        id === 'hero'
          ? 0
          : Math.max(0, target.getBoundingClientRect().top + window.scrollY - headerOffset);

      if (this.lenis && immediate) {
        this.lenis.scrollTo(top, { immediate: true, force: true });
      } else {
        window.scrollTo({
          top,
          behavior: immediate ? 'auto' : 'smooth',
        });
      }
      ScrollTrigger.update();
      this.scheduleMeasure();
    }

    if (options.updateHash !== false && window.history?.replaceState) {
      const nextHash =
        id === 'hero' ? window.location.pathname + window.location.search : `#${id}`;
      window.history.replaceState(null, '', nextHash);
    }
  }

  public destroy(): void {
    if (!this.mounted) return;
    this.mounted = false;

    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    if (this.refreshTimer) {
      window.clearTimeout(this.refreshTimer);
      this.refreshTimer = 0;
    }
    if (this.anchorRetryTimer) {
      window.clearTimeout(this.anchorRetryTimer);
      this.anchorRetryTimer = 0;
    }

    this.unsubscribeResponsive?.();
    this.unsubscribeResponsive = null;

    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    window.removeEventListener('scroll', this.scheduleMeasure);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleOrientationChange);

    this.destroyLenis();
    this.listeners.clear();
  }
}
