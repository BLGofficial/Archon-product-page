export interface LimiterParams {
  threshold: number; // -18.0 .. 0.0 dB
  ceiling: number; // -3.0 .. 0.0 dBTP
  release: number; // 10 .. 500 ms
  lookahead: number; // 0.0 .. 10.0 ms
}

export const LIMITER_LIMITS = {
  minThreshold: -18.0,
  maxThreshold: 0.0,
  minCeiling: -3.0,
  maxCeiling: 0.0,
  minRelease: 10,
  maxRelease: 500,
  minLookahead: 0.0,
  maxLookahead: 10.0,
} as const;

export const DEFAULT_LIMITER_PARAMS: LimiterParams = {
  threshold: -6.0,
  ceiling: -1.0,
  release: 85,
  lookahead: 2.5,
};

/**
 * Exact illustrative reference values from the supplied ARCHON screenshot.
 * Clearly disclosed in the UI as demonstration values, not live audio measurements.
 */
export const SCREENSHOT_DEMO_LOUDNESS = {
  integratedLufs: -14.0,
  shortTermLufs: -13.2,
  truePeakDbtp: -1.0,
  gainReductionDb: 1.4,
} as const;

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Deterministic illustrative mastering waveform sample in dBFS (-58 .. -0.2)
 * for a given time coordinate t (seconds). Used solely for visual demonstration.
 */
export function sampleDemoWaveformDb(t: number): number {
  const beat = (t * 2.05) % 1;
  const halfBeat = (t * 2.05 + 0.5) % 1;
  const bar = (t * 0.5125) % 1;

  const kick = Math.exp(-beat * 11.5) * 18.5;
  const snare = Math.exp(-halfBeat * 14.0) * 14.2;
  const accent = bar < 0.14 ? Math.exp(-bar * 20) * 6.5 : 0;

  const body =
    Math.sin(t * 1.4) * 5.2 +
    Math.sin(t * 3.1 + 0.8) * 3.1 +
    Math.cos(t * 6.7) * 1.9 +
    Math.sin(t * 13.4) * 1.1;

  return clamp(-25.8 + kick + snare * 0.82 + accent + body, -56, -0.4);
}

/**
 * Computes illustrative baseline loudness readouts anchored to the exact screenshot values
 * (-14.0 LUFS / -13.2 LUFS / -1.0 dBTP / 1.4 dB GR) at default calibration, scaling smoothly
 * when the visitor adjusts Threshold or Ceiling.
 */
export function computeDemoLoudnessReadouts(
  params: LimiterParams,
  dynamicPulse = 0
): {
  integratedLufs: number;
  shortTermLufs: number;
  truePeakDbtp: number;
  gainReductionDb: number;
} {
  const thresholdDelta = DEFAULT_LIMITER_PARAMS.threshold - params.threshold; // positive when driven harder
  const ceilingDelta = params.ceiling - DEFAULT_LIMITER_PARAMS.ceiling;

  const integrated = clamp(
    SCREENSHOT_DEMO_LOUDNESS.integratedLufs + thresholdDelta * 0.55 + ceilingDelta * 0.65,
    -24.0,
    -6.0
  );

  const shortTerm = clamp(
    SCREENSHOT_DEMO_LOUDNESS.shortTermLufs +
      thresholdDelta * 0.6 +
      ceilingDelta * 0.65 +
      dynamicPulse * 0.45,
    -23.5,
    -5.5
  );

  const truePeak = clamp(params.ceiling, -3.0, 0.0);

  const gainReduction = clamp(
    SCREENSHOT_DEMO_LOUDNESS.gainReductionDb +
      Math.max(-1.4, thresholdDelta * 0.48) +
      Math.max(0, dynamicPulse * 0.85),
    0.0,
    12.0
  );

  return {
    integratedLufs: Math.round(integrated * 10) / 10,
    shortTermLufs: Math.round(shortTerm * 10) / 10,
    truePeakDbtp: Math.round(truePeak * 10) / 10,
    gainReductionDb: Math.round(gainReduction * 10) / 10,
  };
}

export function thresholdToNorm(db: number): number {
  return clamp(
    (db - LIMITER_LIMITS.minThreshold) /
      (LIMITER_LIMITS.maxThreshold - LIMITER_LIMITS.minThreshold),
    0,
    1
  );
}

export function normToThreshold(norm: number): number {
  const val =
    LIMITER_LIMITS.minThreshold +
    clamp(norm, 0, 1) * (LIMITER_LIMITS.maxThreshold - LIMITER_LIMITS.minThreshold);
  return Math.round(val * 10) / 10;
}

export function ceilingToNorm(dbtp: number): number {
  return clamp(
    (dbtp - LIMITER_LIMITS.minCeiling) /
      (LIMITER_LIMITS.maxCeiling - LIMITER_LIMITS.minCeiling),
    0,
    1
  );
}

export function normToCeiling(norm: number): number {
  const val =
    LIMITER_LIMITS.minCeiling +
    clamp(norm, 0, 1) * (LIMITER_LIMITS.maxCeiling - LIMITER_LIMITS.minCeiling);
  return Math.round(val * 10) / 10;
}

export function releaseToNorm(ms: number): number {
  const r = clamp(ms, LIMITER_LIMITS.minRelease, LIMITER_LIMITS.maxRelease);
  return (
    Math.log(r / LIMITER_LIMITS.minRelease) /
    Math.log(LIMITER_LIMITS.maxRelease / LIMITER_LIMITS.minRelease)
  );
}

export function normToRelease(norm: number): number {
  const r =
    LIMITER_LIMITS.minRelease *
    Math.pow(LIMITER_LIMITS.maxRelease / LIMITER_LIMITS.minRelease, clamp(norm, 0, 1));
  return Math.round(r);
}

export function lookaheadToNorm(ms: number): number {
  return clamp(
    (ms - LIMITER_LIMITS.minLookahead) /
      (LIMITER_LIMITS.maxLookahead - LIMITER_LIMITS.minLookahead),
    0,
    1
  );
}

export function normToLookahead(norm: number): number {
  const val =
    LIMITER_LIMITS.minLookahead +
    clamp(norm, 0, 1) * (LIMITER_LIMITS.maxLookahead - LIMITER_LIMITS.minLookahead);
  return Math.round(val * 10) / 10;
}

export function formatLufs(val: number): string {
  const sign = val < 0 ? '−' : '';
  return `${sign}${Math.abs(val).toFixed(1)} LUFS`;
}

export function formatDbtp(val: number): string {
  const clean = Math.abs(val) < 0.05 ? 0 : val;
  const sign = clean < 0 ? '−' : '';
  return `${sign}${Math.abs(clean).toFixed(1)} dBTP`;
}

export function formatSignedDb(val: number): string {
  const clean = Math.abs(val) < 0.05 ? 0 : val;
  const sign = clean < 0 ? '−' : '';
  return `${sign}${Math.abs(clean).toFixed(1)} dB`;
}
