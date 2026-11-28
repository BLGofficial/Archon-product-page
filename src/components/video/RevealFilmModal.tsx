import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import { ASSET_MANIFEST, CINEMATIC_SCENES } from '../../config/assets';

interface RevealFilmModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Clean distraction-free modal presenting 06-final-reveal.mp4.
 * Starts muted to respect browser autoplay policies; sound is strictly user-initiated.
 */
export const RevealFilmModal: React.FC<RevealFilmModalProps> = ({ open, onClose }) => {
  const scene = CINEMATIC_SCENES['final-reveal'];
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [useFallback, setUseFallback] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);

    const video = videoRef.current;
    if (video) {
      video.currentTime = 0;
      video.muted = true;
      setMuted(true);
      video
        .play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    }

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().then(() => setPlaying(true)).catch(() => {});
    } else {
      video.pause();
      setPlaying(false);
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`ARCHON Mastering Edition — ${scene.title}`}
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-obsidian/94 backdrop-blur-md p-4 sm:p-8"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="archon-surface-floating rounded-[var(--radius-lg)] w-full max-w-5xl overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-[var(--border-hairline)] flex items-center justify-between gap-4 bg-[var(--surface-glass-panel)]">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={ASSET_MANIFEST.brand.emblem.src}
              alt=""
              aria-hidden="true"
              width={20}
              height={19}
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-5 h-5 object-contain shrink-0"
            />
            <span className="type-mono text-xs text-gold shrink-0">{scene.code}</span>
            <span className="text-xs sm:text-sm font-medium text-ink-primary truncate">
              ARCHON Mastering Edition — {scene.title}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reveal film"
            className="inline-flex items-center justify-center w-9 h-9 rounded-[var(--radius-sm)] text-ink-secondary hover:text-ink-primary hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative aspect-video bg-obsidian">
          {!hasError ? (
            <video
              ref={videoRef}
              src={useFallback ? scene.fallbackSrc : scene.src}
              poster={scene.poster ?? undefined}
              muted
              loop
              playsInline
              preload="metadata"
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onError={() => {
                if (!useFallback && scene.fallbackSrc !== scene.src) {
                  setUseFallback(true);
                } else {
                  setHasError(true);
                }
              }}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-obsidian">
              <p className="type-mono text-xs text-signal-alert">Reveal film unavailable</p>
              <p className="text-xs text-ink-secondary mt-1.5">
                {scene.filename} could not be decoded in this browser session.
              </p>
            </div>
          )}

          <div className="absolute bottom-4 right-4 flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? 'Pause film' : 'Play film'}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[var(--radius-sm)] archon-surface-glass text-xs font-medium text-ink-primary hover:border-[var(--border-metallic-gold)] hover:text-gold transition-colors cursor-pointer"
            >
              {playing ? (
                <Pause className="w-3.5 h-3.5 text-gold" />
              ) : (
                <Play className="w-3.5 h-3.5 text-gold" />
              )}
              <span>{playing ? 'Pause' : 'Play'}</span>
            </button>

            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[var(--radius-sm)] archon-surface-glass text-xs font-medium text-ink-primary hover:border-[var(--border-metallic-gold)] hover:text-gold transition-colors cursor-pointer"
            >
              {muted ? (
                <VolumeX className="w-3.5 h-3.5 text-ink-secondary" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-gold" />
              )}
              <span>{muted ? 'Enable Sound' : 'Sound On'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
