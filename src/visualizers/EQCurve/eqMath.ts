export type EQChannelMode = 'Stereo' | 'Mid' | 'Side';
export type EQFilterType = 'Bell' | 'Low Shelf' | 'High Shelf';

export interface EQBand {
  id: number;
  label: string;
  freq: number; // Hz: 20 .. 20000
  gain: number; // dB: -12 .. +12
  q: number; // 0.3 .. 8.0
  type: EQFilterType;
}

export const EQ_LIMITS = {
  minFreq: 20,
  maxFreq: 20000,
  minGain: -12,
  maxGain: 12,
  minQ: 0.3,
  maxQ: 8.0,
} as const;

export const FREQ_GRID_TICKS: readonly { hz: number; label: string }[] = [
  { hz: 20, label: '20' },
  { hz: 50, label: '50' },
  { hz: 100, label: '100' },
  { hz: 200, label: '200' },
  { hz: 500, label: '500' },
  { hz: 1000, label: '1k' },
  { hz: 2000, label: '2k' },
  { hz: 5000, label: '5k' },
  { hz: 10000, label: '10k' },
  { hz: 20000, label: '20k Hz' },
];

export const MINOR_FREQ_LINES: readonly number[] = [
  30, 40, 60, 70, 80, 90, 300, 400, 600, 700, 800, 900, 3000, 4000, 6000, 7000, 8000, 9000,
];

export const DB_GRID_TICKS: readonly number[] = [12, 6, 0, -6, -12];

/**
 * Default Stereo, Mid, and Side curves modeled directly on the supplied ARCHON screenshot
 * (Band 4 calibrated at 3.20 kHz, -1.5 dB, Q 1.20 Bell).
 */
export function createInitialBandsByMode(): Record<EQChannelMode, EQBand[]> {
  return {
    Stereo: [
      { id: 1, label: 'Band 1', freq: 48, gain: 0.4, q: 0.8, type: 'Low Shelf' },
      { id: 2, label: 'Band 2', freq: 135, gain: 3.4, q: 1.15, type: 'Bell' },
      { id: 3, label: 'Band 3', freq: 460, gain: 0.2, q: 1.4, type: 'Bell' },
      { id: 4, label: 'Band 4', freq: 3200, gain: -1.5, q: 1.2, type: 'Bell' },
      { id: 5, label: 'Band 5', freq: 11200, gain: 1.8, q: 0.75, type: 'High Shelf' },
    ],
    Mid: [
      { id: 1, label: 'Band 1', freq: 55, gain: 1.6, q: 0.85, type: 'Low Shelf' },
      { id: 2, label: 'Band 2', freq: 210, gain: -1.2, q: 1.6, type: 'Bell' },
      { id: 3, label: 'Band 3', freq: 920, gain: 0.8, q: 1.3, type: 'Bell' },
      { id: 4, label: 'Band 4', freq: 3200, gain: 1.1, q: 1.4, type: 'Bell' },
      { id: 5, label: 'Band 5', freq: 9500, gain: -0.6, q: 0.9, type: 'High Shelf' },
    ],
    Side: [
      { id: 1, label: 'Band 1', freq: 95, gain: -4.2, q: 0.75, type: 'Low Shelf' },
      { id: 2, label: 'Band 2', freq: 340, gain: -0.8, q: 1.25, type: 'Bell' },
      { id: 3, label: 'Band 3', freq: 1450, gain: 0.9, q: 1.1, type: 'Bell' },
      { id: 4, label: 'Band 4', freq: 4800, gain: 1.8, q: 1.05, type: 'Bell' },
      { id: 5, label: 'Band 5', freq: 12800, gain: 2.9, q: 0.7, type: 'High Shelf' },
    ],
  };
}

const LOG_MIN = Math.log10(EQ_LIMITS.minFreq);
const LOG_MAX = Math.log10(EQ_LIMITS.maxFreq);
const LOG_SPAN = LOG_MAX - LOG_MIN;

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function freqToNorm(freq: number): number {
  const f = clamp(freq, EQ_LIMITS.minFreq, EQ_LIMITS.maxFreq);
  return (Math.log10(f) - LOG_MIN) / LOG_SPAN;
}

export function normToFreq(norm: number): number {
  const n = clamp(norm, 0, 1);
  return Math.pow(10, LOG_MIN + n * LOG_SPAN);
}

export function gainToNorm(gain: number): number {
  return (EQ_LIMITS.maxGain - clamp(gain, EQ_LIMITS.minGain, EQ_LIMITS.maxGain)) /
    (EQ_LIMITS.maxGain - EQ_LIMITS.minGain);
}

export function normToGain(norm: number): number {
  const n = clamp(norm, 0, 1);
  return EQ_LIMITS.maxGain - n * (EQ_LIMITS.maxGain - EQ_LIMITS.minGain);
}

/**
 * Evaluates a single parametric filter band's gain contribution in dB at frequency f (Hz).
 * Smooth log-frequency bell and S-curve shelving transfer approximation matching studio EQ curves.
 */
export function evaluateBandResponseDb(band: EQBand, freqHz: number): number {
  if (Math.abs(band.gain) < 0.001) return 0;

  const octaves = Math.log2(freqHz / band.freq);

  if (band.type === 'Bell') {
    const bw = 1.0 / Math.max(0.25, band.q);
    // Smooth peaking resonance curve
    const x = octaves / (bw * 0.68);
    return band.gain / (1 + x * x * 1.35);
  }

  if (band.type === 'Low Shelf') {
    const slope = 1.85 + Math.min(3.5, band.q * 1.15);
    const transition = 1 / (1 + Math.exp(octaves * slope));
    return band.gain * transition;
  }

  // High Shelf
  const slope = 1.85 + Math.min(3.5, band.q * 1.15);
  const transition = 1 / (1 + Math.exp(-octaves * slope));
  return band.gain * transition;
}

export function evaluateTotalResponseDb(bands: readonly EQBand[], freqHz: number): number {
  let sum = 0;
  for (let i = 0; i < bands.length; i++) {
    sum += evaluateBandResponseDb(bands[i], freqHz);
  }
  return clamp(sum, EQ_LIMITS.minGain - 1.5, EQ_LIMITS.maxGain + 1.5);
}

export function formatFrequency(hz: number): string {
  if (hz >= 1000) {
    const khz = hz / 1000;
    return khz >= 10 ? `${khz.toFixed(1)} kHz` : `${khz.toFixed(2)} kHz`;
  }
  return `${Math.round(hz)} Hz`;
}

export function formatGain(db: number): string {
  const rounded = Math.abs(db) < 0.05 ? 0 : db;
  const sign = rounded > 0 ? '+' : rounded < 0 ? '−' : '';
  return `${sign}${Math.abs(rounded).toFixed(1)} dB`;
}

export function formatQ(q: number): string {
  return q.toFixed(2);
}
