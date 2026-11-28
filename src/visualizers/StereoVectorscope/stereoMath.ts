export type StereoPresetKey = 'narrow' | 'centered' | 'wide';

export interface StereoParams {
  width: number; // 0 .. 200 (%) — 0 = mono/narrow, 100 = centered, 200 = wide
  pan: number; // -50 .. +50 (L..C..R)
  space: number; // 0 .. 100 (%) — 3D depth ambience
  bands: [number, number, number, number]; // 4 band widths: Low, Low-Mid, High-Mid, High (0..200%)
}

export const STEREO_BAND_LABELS = [
  { index: 0, name: 'Band 1', range: 'Low' },
  { index: 1, name: 'Band 2', range: 'Low-Mid' },
  { index: 2, name: 'Band 3', range: 'High-Mid' },
  { index: 3, name: 'Band 4', range: 'High' },
] as const;

export const STEREO_PRESETS: Record<
  StereoPresetKey,
  { label: string; description: string; params: StereoParams }
> = {
  narrow: {
    label: 'Narrow',
    description: 'Focused mono-compatible center image with high phase coherence',
    params: {
      width: 28,
      pan: 0,
      space: 14,
      bands: [15, 28, 36, 44],
    },
  },
  centered: {
    label: 'Centered',
    description: 'Balanced studio stereo spread anchored around a tight low-end core',
    params: {
      width: 105,
      pan: 0,
      space: 42,
      bands: [45, 95, 118, 130],
    },
  },
  wide: {
    label: 'Wide',
    description: 'Expansive lateral stereo stage with elevated upper-band spatial depth',
    params: {
      width: 172,
      pan: 0,
      space: 78,
      bands: [65, 140, 178, 192],
    },
  },
};

export const DEFAULT_STEREO_PARAMS: StereoParams = STEREO_PRESETS.centered.params;

export interface StereoParticleSeed {
  bandIndex: 0 | 1 | 2 | 3;
  baseRadius: number; // 0.08..0.92
  angleSeed: number;
  depthSeed: number; // -1..1
  speed: number;
  phase: number;
  size: number;
  isRayTip: boolean;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Deterministic seeded PRNG so the 3D cyan vectorscope particle cloud is stable and repeatable.
 */
export function createStereoParticles(count = 420): StereoParticleSeed[] {
  let seed = 133791;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  const particles: StereoParticleSeed[] = [];
  for (let i = 0; i < count; i++) {
    const bandIndex = (i % 4) as 0 | 1 | 2 | 3;
    // Inner bands (Low) cluster nearer the center core; higher bands extend toward outer field
    const bandBase = 0.16 + bandIndex * 0.17;
    const baseRadius = clamp(bandBase + rand() * 0.34, 0.08, 0.92);

    particles.push({
      bandIndex,
      baseRadius,
      angleSeed: rand() * Math.PI * 2,
      depthSeed: rand() * 2 - 1,
      speed: 0.35 + rand() * 0.95,
      phase: rand() * Math.PI * 2,
      size: 0.9 + rand() * 1.9,
      isRayTip: i % 9 === 0,
    });
  }
  return particles;
}

/**
 * Computes illustrative phase correlation in [-1, +1] from Width, Space, and multi-band widths.
 * Narrow mono approaches +1.00; balanced centered sits near +0.65..+0.78; extreme width drops toward 0 / negative.
 */
export function computePhaseCorrelation(params: StereoParams): number {
  const avgBandWidth =
    (params.bands[0] + params.bands[1] + params.bands[2] + params.bands[3]) / 400; // 0..2
  const globalWidth = params.width / 100; // 0..2
  const combinedWidth = globalWidth * 0.65 + avgBandWidth * 0.35;
  const spaceFactor = params.space / 100;

  // Coherent mono = +0.99; balanced centered ~ +0.70; wide ~ +0.18; extreme wide+space can dip slightly negative
  const raw = 1.0 - Math.pow(combinedWidth, 1.38) * 0.34 - spaceFactor * 0.16;
  return clamp(Math.round(raw * 100) / 100, -0.45, 0.99);
}

export function classifyStereoState(width: number): StereoPresetKey {
  if (width <= 55) return 'narrow';
  if (width >= 140) return 'wide';
  return 'centered';
}

export function formatWidth(width: number): string {
  return `${Math.round(width)}%`;
}

export function formatPan(pan: number): string {
  const rounded = Math.round(pan);
  if (Math.abs(rounded) < 2) return 'C';
  return rounded < 0 ? `${Math.abs(rounded)} L` : `${rounded} R`;
}

export function formatCorrelation(corr: number): string {
  const sign = corr > 0.005 ? '+' : corr < -0.005 ? '−' : '';
  return `${sign}${Math.abs(corr).toFixed(2)}`;
}
