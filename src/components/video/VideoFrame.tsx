import React from 'react';
import { CINEMATIC_SCENES, PlaybackMode, SceneId } from '../../config/assets';
import { ArchonVideo } from './ArchonVideo';

interface VideoFrameProps {
  sceneId: SceneId;
  playbackMode?: PlaybackMode;
  priority?: 'eager' | 'lazy';
  reducedMotion?: boolean;
  aspect?: 'video' | 'wide';
  showCaption?: boolean;
  className?: string;
}

/**
 * Framed cinematic video container wrapping ArchonVideo with floating metallic bezel and scene caption.
 */
export const VideoFrame: React.FC<VideoFrameProps> = ({
  sceneId,
  playbackMode,
  priority = 'lazy',
  reducedMotion = false,
  aspect = 'video',
  showCaption = true,
  className = '',
}) => {
  const scene = CINEMATIC_SCENES[sceneId];
  const resolvedMode = playbackMode ?? scene.playbackMode;

  return (
    <figure
      className={`archon-surface-floating rounded-[var(--radius-lg)] overflow-hidden flex flex-col ${className}`.trim()}
    >
      <div className="flex-1 bg-obsidian">
        <ArchonVideo
          sceneId={sceneId}
          playbackMode={resolvedMode}
          priority={priority}
          reducedMotion={reducedMotion}
          aspectRatio={aspect === 'wide' ? '21/9' : scene.aspectRatio}
          className="h-full"
        />
      </div>

      {showCaption && (
        <figcaption className="px-5 sm:px-6 py-3.5 border-t border-[var(--border-hairline)] bg-[var(--surface-recessed-panel)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="type-mono text-gold font-medium shrink-0">{scene.code}</span>
            <span className="text-ink-primary font-medium truncate">{scene.title}</span>
          </div>
          <span className="text-ink-secondary">{scene.description}</span>
        </figcaption>
      )}
    </figure>
  );
};
