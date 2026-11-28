/**
 * ARCHON SCROLLCRAFT Unified Motion Engine
 *
 * Coordinates all seven modular motion systems under one deterministic lifecycle:
 * - ResponsiveMotionManager
 * - ScrollController
 * - ScrollProgressManager
 * - SceneManager
 * - VideoTimelineController
 * - SectionAnimationController
 * - CameraMotionController
 */

import { DependencyList, RefObject, useEffect, useState } from 'react';
import { SectionId } from '../../app/routes';
import { CameraMotionController } from './CameraMotionController';
import { MotionProfile, ResponsiveMotionManager } from './ResponsiveMotionManager';
import { SceneManager } from './SceneManager';
import { ScrollController } from './ScrollController';
import { ScrollProgressManager } from './ScrollProgressManager';
import {
  SectionAnimationController,
  SectionAnimationFactory,
} from './SectionAnimationController';
import { VideoTimelineController } from './VideoTimelineController';

export {
  CameraMotionController,
  ResponsiveMotionManager,
  SceneManager,
  ScrollController,
  ScrollProgressManager,
  SectionAnimationController,
  VideoTimelineController,
};
export type { MotionProfile, MotionTier } from './ResponsiveMotionManager';
export type { ScrollStateSnapshot, ScrollToSectionOptions } from './ScrollController';
export type {
  SectionLifecycleCallbacks,
  SectionPhase,
  SectionProgressState,
} from './ScrollProgressManager';
export type {
  SectionAnimationCleanup,
  SectionAnimationContext,
  SectionAnimationFactory,
} from './SectionAnimationController';
export type { ScrubBindingConfig } from './VideoTimelineController';

export class ArchonMotionEngine {
  public readonly responsive: ResponsiveMotionManager;
  public readonly scroll: ScrollController;
  public readonly progress: ScrollProgressManager;
  public readonly scenes: SceneManager;
  public readonly video: VideoTimelineController;
  public readonly camera: CameraMotionController;
  public readonly sections: SectionAnimationController;

  private initialized = false;

  constructor() {
    this.responsive = new ResponsiveMotionManager();
    this.scroll = new ScrollController(this.responsive);
    this.progress = new ScrollProgressManager(this.scroll);
    this.scenes = new SceneManager(this.progress);
    this.video = new VideoTimelineController();
    this.camera = new CameraMotionController();
    this.sections = new SectionAnimationController(
      this.responsive,
      this.scroll,
      this.progress,
      this.camera
    );
  }

  public init(): void {
    if (this.initialized) return;
    this.initialized = true;

    this.responsive.init();
    this.scroll.init();
    this.progress.init();
    this.scenes.init();
    this.sections.init();
  }

  public refresh(delayMs = 100): void {
    this.scroll.scheduleRefresh(delayMs);
  }

  public destroy(): void {
    if (!this.initialized) return;
    this.initialized = false;

    this.sections.destroy();
    this.video.destroy();
    this.scenes.destroy();
    this.progress.destroy();
    this.scroll.destroy();
    this.responsive.destroy();
  }
}

export const archonMotionEngine = new ArchonMotionEngine();

/**
 * React hook subscribing ONLY to motion profile tier / reduced-motion changes.
 * Never triggers on scroll frames.
 */
export function useMotionProfile(): MotionProfile {
  const [profile, setProfile] = useState<MotionProfile>(() =>
    archonMotionEngine.responsive.getProfile()
  );

  useEffect(() => {
    archonMotionEngine.responsive.init();
    setProfile(archonMotionEngine.responsive.getProfile());
    return archonMotionEngine.responsive.subscribe(setProfile);
  }, []);

  return profile;
}

/**
 * React hook registering a section's GSAP ScrollTrigger factory into the unified
 * SectionAnimationController. Handles duplicate prevention, responsive rebuilds,
 * and deterministic cleanup automatically.
 */
export function useSectionAnimation(
  sectionId: SectionId,
  elementRef: RefObject<HTMLElement | null>,
  factory: SectionAnimationFactory,
  deps: DependencyList = []
): void {
  useEffect(() => {
    const el = elementRef.current;
    if (!el) return;
    return archonMotionEngine.sections.registerSection(sectionId, el, factory);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sectionId, elementRef, ...deps]);
}
