import { gsap, initGsap } from '../gsap/config';

export {
  archonMotionEngine,
  ArchonMotionEngine,
  CameraMotionController,
  ResponsiveMotionManager,
  SceneManager,
  ScrollController,
  ScrollProgressManager,
  SectionAnimationController,
  VideoTimelineController,
  useMotionProfile,
  useSectionAnimation,
} from '../engine';

export interface TimelineOptions {
  paused?: boolean;
  defaults?: gsap.TweenVars;
}

/**
 * Architectural timeline builder ready for managed GSAP chapters.
 * Ensures GSAP is registered before instantiating any timeline.
 */
export function createManagedTimeline(options: TimelineOptions = {}): gsap.core.Timeline {
  initGsap();
  return gsap.timeline({
    paused: options.paused ?? false,
    defaults: options.defaults,
  });
}
