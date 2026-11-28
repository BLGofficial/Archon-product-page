import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Loader2, Pause, Play } from 'lucide-react';
import {
  ASSET_MANIFEST,
  AssetLoadStatus,
  CINEMATIC_SCENES,
  PlaybackMode,
  SceneId,
} from '../../config/assets';
import { DESIGN_TOKENS } from '../../config/design-tokens';
import { recordMediaRuntimeStatus } from '../../utils/mediaDiagnostics';
import { useMotionProfile } from '../../animations/engine';
import { useScrollVideoScrub } from '../../animations/hooks/useScrollVideoScrub';

export interface ArchonVideoProps {
  sceneId: SceneId;
  /** Override scene default playback mode ('cinematic' | 'scroll') */
  playbackMode?: PlaybackMode;
  /** Eager loads immediately (above-the-fold); lazy defers until approaching viewport */
  priority?: 'eager' | 'lazy';
  /** Respect prefers-reduced-motion */
  reducedMotion?: boolean;
  /** Optional external ScrollTrigger element for Mode B scrubbing */
  scrollTriggerRef?: React.RefObject<HTMLElement | null>;
  /** Optional external normalized scroll progress (0..1) for Mode B */
  scrollProgress?: number;
  /** Optional mutable scroll progress ref (0..1) for 60fps Mode B syncing */
  scrollProgressRef?: React.RefObject<number>;
  /** Optional aspect ratio override (defaults to scene manifest ratio) */
  aspectRatio?: string;
  /** Ambient background mode hides chrome/controls for full-bleed heroes */
  ambient?: boolean;
  /** Show subtle engineering corner ticks & transport controls */
  showControls?: boolean;
  className?: string;
}

// Responsive tier is read from the unified ResponsiveMotionManager (no duplicate matchMedia listeners)

/**
 * ARCHON Cinematic Video Player Component
 * - Poster-first rendering & lazy viewport attachment
 * - Mode A: Normal cinematic playback (viewport-gated muted autoplay where permitted)
 * - Mode B: Scroll-controlled frame-addressable playback (video scrub or image sequence)
 * - Graceful mobile, reduced-motion, loading, and missing-asset fallbacks
 */
export const ArchonVideo: React.FC<ArchonVideoProps> = ({
  sceneId,
  playbackMode,
  priority = 'lazy',
  reducedMotion = false,
  scrollTriggerRef,
  scrollProgress,
  scrollProgressRef,
  aspectRatio,
  ambient = false,
  showControls = true,
  className = '',
}) => {
  const scene = CINEMATIC_SCENES[sceneId];
  const mode: PlaybackMode = playbackMode ?? scene.playbackMode;
  const motionProfile = useMotionProfile();
  const isMobile = motionProfile.tier === 'mobile';
  const effectiveReducedMotion = reducedMotion || motionProfile.reducedMotion;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const progressLabelRef = useRef<HTMLSpanElement | null>(null);

  const [inPreloadZone, setInPreloadZone] = useState(priority === 'eager');
  const [inDecodeZone, setInDecodeZone] = useState(priority === 'eager');
  const [isInView, setIsInView] = useState(priority === 'eager');
  const [loadStatus, setLoadStatus] = useState<AssetLoadStatus>('idle');
  const [isPlaying, setIsPlaying] = useState(false);
  const [userInitiated, setUserInitiated] = useState(false);
  const [useFallbackSrc, setUseFallbackSrc] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Determine whether mobile or reduced-motion should defer playback to poster/tap-to-play
  // Also defer ambient background loops on mobile to avoid heavy background video streaming
  const useMobileDeferred =
    isMobile &&
    !userInitiated &&
    (ambient ||
      scene.mobileFallback.strategy === 'poster' ||
      scene.mobileFallback.strategy === 'tap-to-play');

  const isScrollScrubActive =
    mode === 'scroll' &&
    motionProfile.allowScrollScrubVideo &&
    !effectiveReducedMotion &&
    !useMobileDeferred &&
    loadStatus !== 'error' &&
    loadStatus !== 'missing';

  const hasFrameSequence = Boolean(scene.frameSequence && scene.frameSequence.length > 0);
  const activeTriggerRef = scrollTriggerRef ?? containerRef;

  const { seekToProgress } = useScrollVideoScrub({
    enabled: isScrollScrubActive && inPreloadZone,
    triggerRef: activeTriggerRef,
    videoRef,
    canvasRef,
    frameSequence: scene.frameSequence,
    externalProgress: scrollProgress,
    externalProgressRef: scrollProgressRef,
    progressBarRef,
    progressLabelRef,
  });

  // Lazy-loading, viewport playback, and offscreen decoder eviction observers
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInPreloadZone(true);
      setInDecodeZone(true);
      setIsInView(true);
      return;
    }

    const preloadObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInPreloadZone(true);
          preloadObserver.disconnect();
        }
      },
      { rootMargin: '240px 0px' }
    );

    // Keep hardware decoder attached only within ~900px of viewport (prevents 6 concurrent decoders)
    const decodeObserver = new IntersectionObserver(
      (entries) => {
        const nearViewport = entries.some((e) => e.isIntersecting);
        setInDecodeZone(nearViewport);
      },
      { rootMargin: '900px 0px' }
    );

    const viewObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting);
        setIsInView(visible);
      },
      { threshold: 0.12 }
    );

    if (priority !== 'eager') {
      preloadObserver.observe(el);
    }
    decodeObserver.observe(el);
    viewObserver.observe(el);

    return () => {
      preloadObserver.disconnect();
      decodeObserver.disconnect();
      viewObserver.disconnect();
    };
  }, [priority]);

  // Mode A: Normal cinematic muted autoplay gated by viewport visibility & policies
  useEffect(() => {
    const video = videoRef.current;
    if (!video || mode !== 'cinematic') return;
    if (reducedMotion && !userInitiated) {
      video.pause();
      setIsPlaying(false);
      return;
    }
    if (useMobileDeferred) {
      video.pause();
      setIsPlaying(false);
      return;
    }

    if (isInView && inPreloadZone) {
      video.muted = true;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => setIsPlaying(true))
          .catch(() => {
            // Browser blocked autoplay; remain cleanly on poster with manual Play button
            setIsPlaying(false);
          });
      }
    } else {
      video.pause();
      setIsPlaying(false);
    }
  }, [mode, isInView, inPreloadZone, reducedMotion, userInitiated, useMobileDeferred]);

  // Attach video src ONLY when approaching viewport AND within active decode zone (never all 6 at once)
  const shouldAttachSource =
    inPreloadZone &&
    (priority === 'eager' || inDecodeZone || userInitiated) &&
    !useMobileDeferred &&
    !hasFrameSequence;

  const activeVideoSrc = useFallbackSrc ? scene.fallbackSrc : scene.src;

  useEffect(() => {
    if (shouldAttachSource && loadStatus === 'idle') {
      setLoadStatus('loading');
    } else if (!shouldAttachSource && videoRef.current && videoRef.current.hasAttribute('src')) {
      // Release far-offscreen video decoder memory cleanly while preserving poster
      videoRef.current.pause();
      videoRef.current.removeAttribute('src');
      videoRef.current.load();
      setIsPlaying(false);
      setLoadStatus('idle');
    }
  }, [shouldAttachSource, loadStatus]);

  const handleLoadedData = () => {
    setLoadStatus('ready');
    setErrorMessage(null);
    recordMediaRuntimeStatus(
      `scene:${scene.id}`,
      scene.filename,
      activeVideoSrc,
      'scene-video',
      'ready'
    );
    if (mode === 'scroll' && videoRef.current) {
      videoRef.current.pause();
      const initialNorm = scrollProgress ?? scrollProgressRef?.current ?? 0;
      seekToProgress(initialNorm);
    }
  };

  const handleVideoError = () => {
    // Gracefully recover once using original unaltered source before showing error state
    if (!useFallbackSrc && scene.fallbackSrc && scene.fallbackSrc !== scene.src) {
      setUseFallbackSrc(true);
      setLoadStatus('loading');
      return;
    }

    const msg = `Unable to load media file: ${scene.filename}`;
    setLoadStatus('missing');
    setErrorMessage(msg);
    setIsPlaying(false);
    recordMediaRuntimeStatus(
      `scene:${scene.id}`,
      scene.filename,
      activeVideoSrc,
      'scene-video',
      'missing',
      msg
    );
  };

  const handleManualToggle = () => {
    setUserInitiated(true);
    setInPreloadZone(true);
    setInDecodeZone(true);
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      video.muted = true;
      video
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const resolvedPreload: 'none' | 'metadata' | 'auto' = !shouldAttachSource
    ? 'none'
    : mode === 'scroll' || priority === 'eager'
      ? 'auto'
      : 'metadata';

  const posterSrc = isMobile
    ? scene.posterMobile ?? scene.mobileFallback.posterSrc ?? scene.poster
    : scene.poster;
  const showPosterLayer =
    loadStatus !== 'ready' || useMobileDeferred || (reducedMotion && !userInitiated && !isPlaying);
  const hasFailure = loadStatus === 'error' || loadStatus === 'missing';

  return (
    <div
      ref={containerRef}
      data-scene-id={scene.slug}
      data-playback-mode={mode}
      data-media-status={loadStatus}
      className={`relative w-full overflow-hidden bg-obsidian ${className}`.trim()}
      style={aspectRatio ? { aspectRatio } : !ambient ? { aspectRatio: scene.aspectRatio } : undefined}
    >
      {/* Frame-Addressable Image Sequence Canvas (when frameSequence is provided) */}
      {hasFrameSequence && (
        <canvas
          ref={canvasRef}
          aria-label={scene.title}
          className="w-full h-full object-cover block"
        />
      )}

      {/* Video Element (Mode A Cinematic or Mode B Scrubbed) */}
      {!hasFrameSequence && !hasFailure && (
        <video
          ref={videoRef}
          src={shouldAttachSource ? activeVideoSrc : undefined}
          poster={posterSrc ?? undefined}
          muted
          loop={mode === 'cinematic'}
          playsInline
          preload={resolvedPreload}
          aria-label={scene.title}
          onLoadStart={() => setLoadStatus((prev) => (prev === 'ready' ? 'ready' : 'loading'))}
          onLoadedData={handleLoadedData}
          onCanPlay={() => {
            if (loadStatus !== 'ready') handleLoadedData();
          }}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onError={handleVideoError}
          className={`w-full h-full object-cover transition-opacity duration-300 ${
            loadStatus === 'ready' && !useMobileDeferred ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}

      {/* Poster-First Layer (Guaranteed immediate frame before video buffers or on mobile/reduced-motion) */}
      {(showPosterLayer || (hasFailure && ambient)) && (!hasFailure || ambient) && (
        <div className="absolute inset-0 flex items-center justify-center bg-obsidian">
          {posterSrc ? (
            <img
              src={posterSrc}
              alt={scene.posterAlt}
              width={isMobile ? 640 : 1280}
              height={isMobile ? 360 : 720}
              decoding="async"
              loading={priority === 'eager' ? 'eager' : 'lazy'}
              fetchPriority={priority === 'eager' ? 'high' : 'low'}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : ambient ? (
            <div
              aria-hidden="true"
              className="w-full h-full"
              style={{
                background:
                  'radial-gradient(circle at 50% 44%, rgba(217,164,65,0.16) 0%, rgba(23,23,23,0.45) 36%, rgba(9,9,9,1) 76%)',
              }}
            />
          ) : (
            <div className="w-full h-full archon-canvas archon-grid-surface flex flex-col items-center justify-center p-6 text-center">
              <img
                src={ASSET_MANIFEST.brand.emblem.src}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="w-10 h-10 object-contain opacity-45 mb-3"
              />
              <span className="type-mono text-[11px] text-amber tracking-[0.16em]">
                {scene.code} · {scene.title}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Subtle Loading Indicator (only while actively loading video bytes) */}
      {loadStatus === 'loading' && !ambient && !useMobileDeferred && !hasFailure && (
        <div
          role="status"
          aria-live="polite"
          className="absolute inset-0 flex items-center justify-center bg-obsidian/45 pointer-events-none"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[var(--radius-sm)] archon-surface-glass text-xs text-ink-primary">
            <Loader2 className="w-3.5 h-3.5 text-gold animate-spin" />
            <span className="type-mono text-[11px]">Loading {scene.code} {scene.title}</span>
          </div>
        </div>
      )}

      {/* Honest Error / Missing Asset Fallback reporting exact missing filename (non-ambient players) */}
      {hasFailure && !ambient && (
        <div
          role="alert"
          className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-obsidian/92"
        >
          {posterSrc && (
            <img
              src={posterSrc}
              alt={scene.posterAlt}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
            />
          )}
          <div className="relative z-10 max-w-md archon-surface-glass rounded-[var(--radius-md)] p-5 space-y-2">
            <div className="inline-flex items-center gap-2 text-signal-alert text-xs font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Media Asset Unavailable</span>
            </div>
            <p className="type-mono text-[11px] text-ink-primary break-all">
              Missing filename: {scene.filename}
            </p>
            {errorMessage && (
              <p className="text-xs text-ink-secondary">{errorMessage}</p>
            )}
          </div>
        </div>
      )}

      {/* Engineered Precision Corner Hairlines & Controls (non-ambient mode) */}
      {!ambient && !hasFailure && (
        <>
          <span
            aria-hidden="true"
            className="hidden sm:block pointer-events-none absolute top-3 left-3 w-3 h-3 border-t border-l border-[var(--border-metallic-gold)]"
          />
          <span
            aria-hidden="true"
            className="hidden sm:block pointer-events-none absolute top-3 right-3 w-3 h-3 border-t border-r border-[var(--border-metallic-gold)]"
          />

          {/* Mode B Scroll-Synchronized Progress Hairline (Direct DOM transform — zero React renders) */}
          {mode === 'scroll' && isScrollScrubActive && (
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-[2px] bg-white/[0.08] pointer-events-none"
            >
              <div
                ref={progressBarRef}
                className="h-full w-full origin-left bg-gradient-to-r from-cyan-signal to-gold will-change-transform scale-x-0"
              />
            </div>
          )}

          {/* Controls Overlay */}
          {showControls && (
            <div className="absolute bottom-3.5 inset-x-3.5 flex items-center justify-between gap-3 pointer-events-none">
              <span className="pointer-events-auto px-2.5 py-1 rounded-[var(--radius-sm)] archon-surface-glass text-[10px] type-mono text-ink-secondary">
                {scene.code} · {mode === 'scroll' && isScrollScrubActive ? 'Scroll-Synced' : 'Cinematic'}
                {mode === 'scroll' && isScrollScrubActive && (
                  <>
                    {' · '}
                    <span ref={progressLabelRef}>0%</span>
                  </>
                )}
              </span>

              {(mode === 'cinematic' || reducedMotion || useMobileDeferred) && (
                <button
                  type="button"
                  onClick={handleManualToggle}
                  aria-label={isPlaying ? `Pause ${scene.title}` : `Play ${scene.title}`}
                  className="pointer-events-auto inline-flex items-center gap-2 px-3.5 py-2 rounded-[var(--radius-sm)] archon-surface-glass text-xs font-medium text-ink-primary hover:border-[var(--border-metallic-gold)] hover:text-gold transition-colors cursor-pointer"
                >
                  {isPlaying ? (
                    <Pause className="w-3.5 h-3.5 text-gold" />
                  ) : (
                    <Play className="w-3.5 h-3.5 text-gold" />
                  )}
                  <span>
                    {isPlaying
                      ? 'Pause'
                      : useMobileDeferred
                        ? scene.mobileFallback.strategy === 'poster'
                          ? 'Preview Clip'
                          : 'Play Clip'
                        : 'Play'}
                  </span>
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
