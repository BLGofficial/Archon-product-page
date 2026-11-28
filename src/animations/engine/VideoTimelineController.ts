/**
 * VideoTimelineController
 *
 * Unified media synchronization controller for ARCHON SCROLLCRAFT.
 * - Mode A ('cinematic'): Time-based, viewport-gated muted playback for environmental sequences.
 * - Mode B ('scroll'): Deterministic frame-addressable scrubbing (HTMLVideoElement or Canvas image
 *   sequence) synchronized to normalized scroll progress (0..1) via seek-gated RAF interpolation.
 * - Supports forward, reverse, and rapid scrubbing with seek-lock timeout recovery so fast
 *   scrolling never freezes playback.
 * - Updates optional visual progress bar / percentage DOM nodes directly (zero React re-renders
 *   per scroll frame).
 */

import { initGsap, ScrollTrigger } from '../gsap/config';

export interface ScrubBindingConfig {
  readonly id: string;
  readonly triggerEl: HTMLElement | null;
  readonly videoEl: HTMLVideoElement | null;
  readonly canvasEl?: HTMLCanvasElement | null;
  readonly frameSequence?: readonly string[];
  /** Optional mutable progress ref (0..1) populated by a pinned section timeline */
  readonly externalProgressRef?: { current: number };
  /** Optional static numeric progress override */
  readonly externalProgress?: number;
  readonly start?: string;
  readonly end?: string;
  /** Optional direct DOM progress bar element (width/scaleX updated with zero React renders) */
  readonly progressBarEl?: HTMLElement | null;
  /** Optional direct DOM percentage label element */
  readonly progressLabelEl?: HTMLElement | null;
}

interface ActiveScrubBinding {
  config: ScrubBindingConfig;
  targetProgress: number;
  currentProgress: number;
  isSeeking: boolean;
  seekStartedAt: number;
  lastRenderedPercent: number;
  loadedFrames: HTMLImageElement[];
  trigger: ScrollTrigger | null;
  onSeeked: () => void;
}

export class VideoTimelineController {
  private bindings = new Map<string, ActiveScrubBinding>();
  private rafId = 0;

  private ensureLoopRunning(): void {
    if (this.rafId !== 0 || this.bindings.size === 0 || typeof window === 'undefined') return;
    this.rafId = window.requestAnimationFrame(this.tick);
  }

  private stopLoopIfIdle(): void {
    if (this.bindings.size === 0 && this.rafId !== 0 && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  private renderSequenceFrame(binding: ActiveScrubBinding, norm: number): void {
    const canvas = binding.config.canvasEl;
    const frames = binding.loadedFrames;
    if (!canvas || frames.length === 0) return;

    const idx = Math.max(0, Math.min(frames.length - 1, Math.round(norm * (frames.length - 1))));
    const img = frames[idx];
    if (!img || !img.complete || img.naturalWidth === 0) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (canvas.width !== img.naturalWidth || canvas.height !== img.naturalHeight) {
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  }

  private syncDomProgressIndicators(binding: ActiveScrubBinding, norm: number): void {
    const clamped = Math.max(0, Math.min(1, norm));
    if (binding.config.progressBarEl) {
      binding.config.progressBarEl.style.transform = `scaleX(${clamped})`;
    }
    const pct = Math.round(clamped * 100);
    if (binding.config.progressLabelEl && pct !== binding.lastRenderedPercent) {
      binding.lastRenderedPercent = pct;
      binding.config.progressLabelEl.textContent = `${pct}%`;
    }
  }

  private tick = (now: number): void => {
    this.rafId = 0;

    this.bindings.forEach((binding) => {
      const { config } = binding;
      if (config.externalProgressRef) {
        binding.targetProgress = Math.max(0, Math.min(1, config.externalProgressRef.current ?? 0));
      }

      // Recover seek lock if rapid scrubbing dropped a browser 'seeked' event
      if (binding.isSeeking && now - binding.seekStartedAt > 180) {
        binding.isSeeking = false;
      }

      const diff = binding.targetProgress - binding.currentProgress;
      if (Math.abs(diff) > 0.001) {
        // Slightly faster convergence during rapid jumps (> 15% delta) for responsive reverse/fast scroll
        const smoothing = Math.abs(diff) > 0.15 ? 0.34 : 0.22;
        binding.currentProgress += diff * smoothing;

        this.syncDomProgressIndicators(binding, binding.currentProgress);

        if (binding.loadedFrames.length > 0) {
          this.renderSequenceFrame(binding, binding.currentProgress);
        } else {
          const video = config.videoEl;
          if (video && video.readyState >= 2 && video.duration > 0 && !binding.isSeeking) {
            const desiredTime = binding.currentProgress * Math.max(0, video.duration - 0.04);
            if (Math.abs(desiredTime - video.currentTime) > 0.03) {
              binding.isSeeking = true;
              binding.seekStartedAt = now;
              if (typeof video.fastSeek === 'function' && Math.abs(desiredTime - video.currentTime) > 0.45) {
                try {
                  video.fastSeek(desiredTime);
                } catch {
                  video.currentTime = desiredTime;
                }
              } else {
                video.currentTime = desiredTime;
              }
            }
          }
        }
      }
    });

    if (this.bindings.size > 0) {
      this.rafId = window.requestAnimationFrame(this.tick);
    }
  };

  /**
   * Registers a scroll-scrubbed video or image sequence binding.
   * Automatically replaces any prior binding with the same id (no duplicate ScrollTriggers).
   */
  public registerScrubBinding(config: ScrubBindingConfig): void {
    this.unregisterScrubBinding(config.id);

    const video = config.videoEl;
    if (video) {
      // Strictly guarantee no uncontrolled autoplay in Mode B
      video.pause();
    }

    const initialTarget =
      config.externalProgress !== undefined
        ? Math.max(0, Math.min(1, config.externalProgress))
        : config.externalProgressRef
          ? Math.max(0, Math.min(1, config.externalProgressRef.current ?? 0))
          : 0;

    const binding: ActiveScrubBinding = {
      config,
      targetProgress: initialTarget,
      currentProgress: initialTarget,
      isSeeking: false,
      seekStartedAt: 0,
      lastRenderedPercent: -1,
      loadedFrames: [],
      trigger: null,
      onSeeked: () => {
        binding.isSeeking = false;
      },
    };

    if (video) {
      video.addEventListener('seeked', binding.onSeeked);
    }

    if (config.frameSequence && config.frameSequence.length > 0) {
      const imgs = config.frameSequence.map((src) => {
        const img = new Image();
        img.decoding = 'async';
        img.src = src;
        return img;
      });
      binding.loadedFrames = imgs;
      if (imgs[0]) {
        imgs[0].onload = () => {
          this.renderSequenceFrame(binding, binding.targetProgress);
        };
      }
    }

    const hasExternalSource =
      config.externalProgress !== undefined || config.externalProgressRef !== undefined;

    if (!hasExternalSource && config.triggerEl) {
      initGsap();
      binding.trigger = ScrollTrigger.create({
        id: `archon-video-${config.id}`,
        trigger: config.triggerEl,
        start: config.start ?? 'top 85%',
        end: config.end ?? 'bottom 15%',
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          binding.targetProgress = self.progress;
        },
      });
    }

    this.syncDomProgressIndicators(binding, initialTarget);
    this.bindings.set(config.id, binding);
    this.ensureLoopRunning();
  }

  public setProgress(id: string, progress: number, immediateSeek = false): void {
    const binding = this.bindings.get(id);
    if (!binding) return;

    const clamped = Math.max(0, Math.min(1, progress));
    binding.targetProgress = clamped;

    if (immediateSeek) {
      binding.currentProgress = clamped;
      this.syncDomProgressIndicators(binding, clamped);

      if (binding.loadedFrames.length > 0) {
        this.renderSequenceFrame(binding, clamped);
        return;
      }

      const video = binding.config.videoEl;
      if (video && video.readyState >= 1 && video.duration > 0) {
        video.pause();
        const targetTime = clamped * Math.max(0, video.duration - 0.04);
        if (typeof video.fastSeek === 'function') {
          try {
            video.fastSeek(targetTime);
          } catch {
            video.currentTime = targetTime;
          }
        } else {
          video.currentTime = targetTime;
        }
      }
    }
  }

  public unregisterScrubBinding(id: string): void {
    const existing = this.bindings.get(id);
    if (!existing) return;

    if (existing.config.videoEl) {
      existing.config.videoEl.removeEventListener('seeked', existing.onSeeked);
    }
    existing.trigger?.kill();
    existing.loadedFrames = [];
    this.bindings.delete(id);
    this.stopLoopIfIdle();
  }

  public destroy(): void {
    Array.from(this.bindings.keys()).forEach((id) => this.unregisterScrubBinding(id));
  }
}
