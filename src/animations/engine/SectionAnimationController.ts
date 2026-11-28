/**
 * SectionAnimationController
 *
 * Unified registry and deterministic lifecycle controller for every animated section
 * across ARCHON SCROLLCRAFT.
 *
 * Guarantees:
 * - Zero duplicate ScrollTrigger instances per SectionId (old context is reverted before rebuild).
 * - Automatic clean teardown & rebuild when ResponsiveMotionManager switches between
 *   desktop, tablet, mobile, or reduced-motion profiles.
 * - Single debounced ScrollTrigger.refresh() coalescing layout recalculations across sections.
 */

import { gsap, initGsap } from '../gsap/config';
import { SectionId } from '../../app/routes';
import { CameraMotionController } from './CameraMotionController';
import { MotionProfile, ResponsiveMotionManager } from './ResponsiveMotionManager';
import { ScrollController } from './ScrollController';
import { ScrollProgressManager } from './ScrollProgressManager';

export interface SectionAnimationContext {
  readonly sectionId: SectionId;
  readonly element: HTMLElement;
  readonly profile: MotionProfile;
  readonly responsive: ResponsiveMotionManager;
  readonly camera: CameraMotionController;
  readonly progress: ScrollProgressManager;
  readonly scroll: ScrollController;
}

export type SectionAnimationCleanup = (() => void) | void;
export type SectionAnimationFactory = (
  ctx: SectionAnimationContext
) => SectionAnimationCleanup;

interface RegisteredSection {
  readonly id: SectionId;
  readonly element: HTMLElement;
  readonly factory: SectionAnimationFactory;
  gsapContext: gsap.Context | null;
  extraCleanup: (() => void) | null;
}

export class SectionAnimationController {
  private readonly responsive: ResponsiveMotionManager;
  private readonly scroll: ScrollController;
  private readonly progress: ScrollProgressManager;
  private readonly camera: CameraMotionController;

  private registry = new Map<SectionId, RegisteredSection>();
  private unsubscribeResponsive: (() => void) | null = null;
  private mounted = false;

  constructor(
    responsive: ResponsiveMotionManager,
    scroll: ScrollController,
    progress: ScrollProgressManager,
    camera: CameraMotionController
  ) {
    this.responsive = responsive;
    this.scroll = scroll;
    this.progress = progress;
    this.camera = camera;
  }

  public init(): void {
    if (this.mounted) return;
    this.mounted = true;
    initGsap();

    this.unsubscribeResponsive = this.responsive.subscribe(() => {
      this.rebuildAll();
    });
  }

  /**
   * Registers (or atomically replaces) a section's scroll animation timeline.
   * Ensures any prior GSAP context / ScrollTriggers for this sectionId are killed first.
   */
  public registerSection(
    id: SectionId,
    element: HTMLElement,
    factory: SectionAnimationFactory
  ): () => void {
    initGsap();
    this.teardownEntry(id);

    const entry: RegisteredSection = {
      id,
      element,
      factory,
      gsapContext: null,
      extraCleanup: null,
    };

    this.registry.set(id, entry);
    this.buildEntry(entry);
    this.progress.attachSectionTracker(id, element);
    this.scroll.scheduleRefresh(90);

    return () => {
      // Only unregister if this exact registration is still active
      if (this.registry.get(id) === entry) {
        this.teardownEntry(id);
        this.registry.delete(id);
        this.scroll.scheduleRefresh(90);
      }
    };
  }

  private buildEntry(entry: RegisteredSection): void {
    const profile = this.responsive.getProfile();
    let extraCleanup: (() => void) | null = null;

    const ctx = gsap.context(() => {
      const cleanup = entry.factory({
        sectionId: entry.id,
        element: entry.element,
        profile,
        responsive: this.responsive,
        camera: this.camera,
        progress: this.progress,
        scroll: this.scroll,
      });
      if (typeof cleanup === 'function') {
        extraCleanup = cleanup;
      }
    }, entry.element);

    entry.gsapContext = ctx;
    entry.extraCleanup = extraCleanup;
  }

  private teardownEntry(id: SectionId): void {
    const existing = this.registry.get(id);
    if (!existing) return;

    if (existing.extraCleanup) {
      try {
        existing.extraCleanup();
      } catch {
        // Ignore cleanup errors during teardown
      }
      existing.extraCleanup = null;
    }

    if (existing.gsapContext) {
      existing.gsapContext.revert();
      existing.gsapContext = null;
    }
  }

  /**
   * Deterministic responsive rebuild: kills all section animations cleanly,
   * recreates them for the active MotionProfile, re-syncs section progress trackers,
   * and schedules one ScrollTrigger.refresh().
   */
  public rebuildAll(): void {
    this.registry.forEach((_, id) => this.teardownEntry(id));
    this.registry.forEach((entry) => this.buildEntry(entry));
    this.progress.attachSectionTrackers();
    this.scroll.scheduleRefresh(100);
  }

  public getRegisteredSectionIds(): SectionId[] {
    return Array.from(this.registry.keys());
  }

  public destroy(): void {
    if (!this.mounted) return;
    this.mounted = false;

    this.unsubscribeResponsive?.();
    this.unsubscribeResponsive = null;

    this.registry.forEach((_, id) => this.teardownEntry(id));
    this.registry.clear();
  }
}
