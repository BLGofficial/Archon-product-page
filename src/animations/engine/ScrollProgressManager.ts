/**
 * ScrollProgressManager
 *
 * Computes and broadcasts normalized scroll progress (0..1) for:
 * - Global document progression
 * - Every registered section (entry, exit, scrubbing, pinning, reverse playback)
 * - Active section transitions (emitted only on change — zero per-frame React churn)
 */

import { initGsap, ScrollTrigger } from '../gsap/config';
import { OBSERVED_SECTION_IDS, SectionId } from '../../app/routes';
import { ScrollController, ScrollStateSnapshot } from './ScrollController';

export type SectionPhase = 'before' | 'entering' | 'active' | 'leaving' | 'after';

export interface SectionProgressState {
  readonly id: SectionId;
  /** Normalized progress 0..1 across section scroll range */
  readonly progress: number;
  readonly isActive: boolean;
  readonly direction: 1 | -1;
  readonly phase: SectionPhase;
}

export interface SectionLifecycleCallbacks {
  onProgress?: (state: SectionProgressState) => void;
  onEnter?: (state: SectionProgressState) => void;
  onLeave?: (state: SectionProgressState) => void;
  onEnterBack?: (state: SectionProgressState) => void;
  onLeaveBack?: (state: SectionProgressState) => void;
}

export type GlobalProgressListener = (snapshot: ScrollStateSnapshot) => void;
export type ActiveSectionListener = (activeSection: SectionId, previousSection: SectionId) => void;

const HEADER_OFFSET_PX = 76;

export class ScrollProgressManager {
  private readonly scrollController: ScrollController;
  private unsubscribeScroll: (() => void) | null = null;

  private sectionStates = new Map<SectionId, SectionProgressState>();
  private sectionTriggers = new Map<SectionId, ScrollTrigger>();
  private sectionSubscribers = new Map<SectionId, Set<SectionLifecycleCallbacks>>();
  private activeSectionListeners = new Set<ActiveSectionListener>();

  private activeSection: SectionId = 'hero';
  private mounted = false;

  constructor(scrollController: ScrollController) {
    this.scrollController = scrollController;
    for (const id of OBSERVED_SECTION_IDS) {
      this.sectionStates.set(id, {
        id,
        progress: 0,
        isActive: id === 'hero',
        direction: 1,
        phase: id === 'hero' ? 'active' : 'before',
      });
    }
  }

  public init(): void {
    if (this.mounted || typeof window === 'undefined') return;
    this.mounted = true;
    initGsap();

    this.unsubscribeScroll = this.scrollController.subscribe((snapshot) => {
      this.evaluateActiveSection(snapshot);
    });

    // Attach lightweight normalized progress trackers once DOM sections are mounted
    window.setTimeout(() => {
      if (this.mounted) {
        this.attachSectionTrackers();
      }
    }, 60);
  }

  /**
   * Attaches (or atomically re-binds) a single section's normalized 0..1 ScrollTrigger.
   * Called automatically when lazy-loaded sections mount so triggers never stay bound
   * to unmounted Suspense placeholders.
   */
  public attachSectionTracker(id: SectionId, element?: HTMLElement | null): void {
    if (typeof document === 'undefined') return;

    const existing = this.sectionTriggers.get(id);
    if (existing) {
      existing.kill();
      this.sectionTriggers.delete(id);
    }

    const el = element ?? document.getElementById(id);
    if (!el) return;

    const trigger = ScrollTrigger.create({
      id: `archon-progress-${id}`,
      trigger: el,
      start: 'top bottom',
      end: 'bottom top',
      invalidateOnRefresh: true,
      onEnter: (self) => {
        const state = this.updateState(id, self.progress, true, 1, 'entering');
        this.notifySection(id, (cb) => cb.onEnter?.(state));
      },
      onLeave: () => {
        const state = this.updateState(id, 1, false, 1, 'after');
        this.notifySection(id, (cb) => cb.onLeave?.(state));
      },
      onEnterBack: (self) => {
        const state = this.updateState(id, self.progress, true, -1, 'entering');
        this.notifySection(id, (cb) => cb.onEnterBack?.(state));
      },
      onLeaveBack: () => {
        const state = this.updateState(id, 0, false, -1, 'before');
        this.notifySection(id, (cb) => cb.onLeaveBack?.(state));
      },
      onUpdate: (self) => {
        const dir: 1 | -1 = self.direction < 0 ? -1 : 1;
        const phase: SectionPhase =
          self.progress <= 0.08
            ? 'entering'
            : self.progress >= 0.92
              ? 'leaving'
              : 'active';
        const state = this.updateState(id, self.progress, self.isActive, dir, phase);
        this.notifySection(id, (cb) => cb.onProgress?.(state));
      },
    });

    this.sectionTriggers.set(id, trigger);
  }

  /**
   * Creates one normalized 0..1 ScrollTrigger per section (no duplicates) supporting
   * entry, exit, reverse playback, and progress callbacks.
   */
  public attachSectionTrackers(): void {
    if (typeof document === 'undefined') return;

    for (const id of OBSERVED_SECTION_IDS) {
      this.attachSectionTracker(id);
    }
  }

  /**
   * Allows a pinned section timeline to publish its exact pinned 0..1 progress
   * directly into the centralized progress store without React re-renders.
   */
  public publishPinnedProgress(id: SectionId, progress: number, direction: 1 | -1): void {
    const clamped = Math.min(1, Math.max(0, progress));
    const phase: SectionPhase =
      clamped <= 0.05 ? 'entering' : clamped >= 0.95 ? 'leaving' : 'active';
    const state = this.updateState(id, clamped, clamped > 0 && clamped < 1, direction, phase);
    this.notifySection(id, (cb) => cb.onProgress?.(state));
  }

  private updateState(
    id: SectionId,
    progress: number,
    isActive: boolean,
    direction: 1 | -1,
    phase: SectionPhase
  ): SectionProgressState {
    const state: SectionProgressState = {
      id,
      progress: Math.min(1, Math.max(0, progress)),
      isActive,
      direction,
      phase,
    };
    this.sectionStates.set(id, state);
    return state;
  }

  private notifySection(
    id: SectionId,
    invoke: (callbacks: SectionLifecycleCallbacks) => void
  ): void {
    const subs = this.sectionSubscribers.get(id);
    if (!subs || subs.size === 0) return;
    subs.forEach(invoke);
  }

  private evaluateActiveSection(snapshot: ScrollStateSnapshot): void {
    if (typeof window === 'undefined') return;

    const { scrollY, maxScroll } = snapshot;
    const viewportHeight = window.innerHeight;
    let nextActive: SectionId = 'hero';

    if (scrollY < 48) {
      nextActive = 'hero';
    } else if (maxScroll > 0 && scrollY >= maxScroll - 64) {
      nextActive = 'conversion';
    } else {
      const activationOffset = Math.max(HEADER_OFFSET_PX + 24, viewportHeight * 0.32);
      for (const id of OBSERVED_SECTION_IDS) {
        const el = document.getElementById(id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= activationOffset) {
          nextActive = id;
        }
      }
    }

    if (nextActive !== this.activeSection) {
      const prev = this.activeSection;
      this.activeSection = nextActive;
      this.activeSectionListeners.forEach((listener) => listener(nextActive, prev));
    }
  }

  public getSectionState(id: SectionId): SectionProgressState {
    return (
      this.sectionStates.get(id) ?? {
        id,
        progress: 0,
        isActive: false,
        direction: 1,
        phase: 'before',
      }
    );
  }

  public getActiveSection(): SectionId {
    return this.activeSection;
  }

  public subscribeGlobal(listener: GlobalProgressListener): () => void {
    return this.scrollController.subscribe(listener);
  }

  public subscribeSection(
    id: SectionId,
    callbacks: SectionLifecycleCallbacks
  ): () => void {
    let subs = this.sectionSubscribers.get(id);
    if (!subs) {
      subs = new Set();
      this.sectionSubscribers.set(id, subs);
    }
    subs.add(callbacks);
    return () => {
      subs?.delete(callbacks);
    };
  }

  public subscribeActiveSection(listener: ActiveSectionListener): () => void {
    this.activeSectionListeners.add(listener);
    return () => {
      this.activeSectionListeners.delete(listener);
    };
  }

  public destroy(): void {
    if (!this.mounted) return;
    this.mounted = false;

    this.unsubscribeScroll?.();
    this.unsubscribeScroll = null;

    this.sectionTriggers.forEach((st) => st.kill());
    this.sectionTriggers.clear();
    this.sectionSubscribers.clear();
    this.activeSectionListeners.clear();
  }
}
