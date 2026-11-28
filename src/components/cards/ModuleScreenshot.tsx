import React from 'react';
import { ASSET_MANIFEST } from '../../config/assets';
import { ModuleKey } from '../../config/product';

/**
 * Exact pixel bounding boxes for each module window within the verified
 * 1376x768 five-module reference collage (EDFE7882-8DD2-4513-A7E2-ED86CDE97945_c06e438a.jpeg).
 * Keeps every panel bezel, knob, curve, and meter faithful to the original interface.
 */
const COLLAGE_NATURAL_WIDTH = 1376;
const COLLAGE_NATURAL_HEIGHT = 768;

const MODULE_CROP_RECTS: Record<
  ModuleKey,
  { x: number; y: number; w: number; h: number; alt: string }
> = {
  eq: {
    x: 10,
    y: 8,
    w: 490,
    h: 344,
    alt: 'ARCHON 01 Parametric EQ module interface with Stereo/Mid/Side curve and spectrum display',
  },
  dynamics: {
    x: 514,
    y: 8,
    w: 464,
    h: 344,
    alt: 'ARCHON 02 Dynamics / Compressor module interface with transfer curve and gain reduction metering',
  },
  harmonics: {
    x: 988,
    y: 8,
    w: 380,
    h: 344,
    alt: 'ARCHON 03 Harmonics module interface with Tape, Tube, and Transistor saturation curve and overtone spectrum',
  },
  stereo: {
    x: 10,
    y: 390,
    w: 458,
    h: 344,
    alt: 'ARCHON 04 Stereo Imaging module interface with polar vectorscope, correlation meter, and multi-band width controls',
  },
  limiter: {
    x: 482,
    y: 390,
    w: 478,
    h: 344,
    alt: 'ARCHON 05 Limiter / Loudness module interface with scrolling waveform history, gain reduction, and LUFS readouts',
  },
};

interface ModuleScreenshotProps {
  moduleKey: ModuleKey;
  /** Keep full module window visible ('meet') or fill frame ('slice') */
  fit?: 'meet' | 'slice';
  className?: string;
}

/**
 * Renders an exact, distortion-free view of an individual ARCHON module directly
 * from the original supplied five-module reference collage without altering the source asset.
 */
export const ModuleScreenshot: React.FC<ModuleScreenshotProps> = React.memo(({
  moduleKey,
  fit = 'meet',
  className = '',
}) => {
  const rect = MODULE_CROP_RECTS[moduleKey];

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-[var(--color-surface-deep)] ${className}`.trim()}
    >
      <svg
        viewBox={`${rect.x} ${rect.y} ${rect.w} ${rect.h}`}
        preserveAspectRatio={fit === 'slice' ? 'xMidYMid slice' : 'xMidYMid meet'}
        role="img"
        aria-label={rect.alt}
        className="w-full h-full block select-none"
      >
        <image
          href={ASSET_MANIFEST.images.moduleSuite.src}
          x="0"
          y="0"
          width={COLLAGE_NATURAL_WIDTH}
          height={COLLAGE_NATURAL_HEIGHT}
        />
      </svg>
    </div>
  );
});
ModuleScreenshot.displayName = 'ModuleScreenshot';
