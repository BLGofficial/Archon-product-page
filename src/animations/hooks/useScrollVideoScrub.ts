import { RefObject, useCallback, useEffect, useId } from 'react';
import { archonMotionEngine } from '../engine';

export interface ScrollVideoScrubOptions {
  /** Whether Mode B scroll-controlled playback is active */
  enabled: boolean;
  /** Container element tracked by GSAP ScrollTrigger */
  triggerRef: RefObject<HTMLElement | null>;
  /** Frame-addressable HTMLVideoElement ref */
  videoRef: RefObject<HTMLVideoElement | null>;
  /** Optional canvas ref when driving a frame-accurate image sequence */
  canvasRef?: RefObject<HTMLCanvasElement | null>;
  /** Optional ordered image-sequence frame URLs */
  frameSequence?: readonly string[];
  /** Optional controlled progress (0..1) overriding internal ScrollTrigger */
  externalProgress?: number;
  /** Optional mutable progress ref (0..1) for 60fps zero-rerender ScrollTrigger syncing */
  externalProgressRef?: RefObject<number>;
  /** Optional direct DOM progress bar element (updated via scaleX without React re-renders) */
  progressBarRef?: RefObject<HTMLElement | null>;
  /** Optional direct DOM percentage readout element */
  progressLabelRef?: RefObject<HTMLElement | null>;
  /** ScrollTrigger start/end bounds */
  start?: string;
  end?: string;
}

/**
 * Mode B — Scroll-Controlled Playback Hook backed by VideoTimelineController.
 * Eliminates per-frame React state renders by updating video frames and optional
 * progress indicators directly via DOM refs inside the unified VideoTimelineController.
 */
export function useScrollVideoScrub({
  enabled,
  triggerRef,
  videoRef,
  canvasRef,
  frameSequence,
  externalProgress,
  externalProgressRef,
  progressBarRef,
  progressLabelRef,
  start = 'top 85%',
  end = 'bottom 15%',
}: ScrollVideoScrubOptions): {
  seekToProgress: (p: number) => void;
} {
  const bindingId = useId();

  useEffect(() => {
    if (!enabled) {
      archonMotionEngine.video.unregisterScrubBinding(bindingId);
      return;
    }

    archonMotionEngine.video.registerScrubBinding({
      id: bindingId,
      triggerEl: triggerRef.current,
      videoEl: videoRef.current,
      canvasEl: canvasRef?.current ?? null,
      frameSequence,
      externalProgress,
      externalProgressRef: externalProgressRef as { current: number } | undefined,
      progressBarEl: progressBarRef?.current ?? null,
      progressLabelEl: progressLabelRef?.current ?? null,
      start,
      end,
    });

    return () => {
      archonMotionEngine.video.unregisterScrubBinding(bindingId);
    };
  }, [
    bindingId,
    enabled,
    triggerRef,
    videoRef,
    canvasRef,
    frameSequence,
    externalProgressRef,
    progressBarRef,
    progressLabelRef,
    start,
    end,
  ]);

  // Synchronize controlled numeric externalProgress if supplied
  useEffect(() => {
    if (!enabled || externalProgress === undefined) return;
    archonMotionEngine.video.setProgress(bindingId, externalProgress, false);
  }, [bindingId, enabled, externalProgress]);

  const seekToProgress = useCallback(
    (p: number) => {
      archonMotionEngine.video.setProgress(bindingId, p, true);
    },
    [bindingId]
  );

  return { seekToProgress };
}
