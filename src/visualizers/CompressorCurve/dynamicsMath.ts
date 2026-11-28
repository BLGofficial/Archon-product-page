export interface DynamicsParams {
  threshold: number; // dB: -48 .. 0
  ratio: number; // 1.0 .. 12.0
  attack: number; // ms: 0.5 .. 100
  release: number; // ms: 20 .. 1000
  makeup: number; // dB: 0 .. 12
}

export const DYNAMICS_LIMITS = {
  minDb: -60,
  maxDb: 0,
  minThreshold: -48,
  maxThreshold: 0,
  minRatio: 1.0,
  maxRatio: 12.0,
  minAttack: 0.5,
  maxAttack: 100,
  minRelease: 20,
  maxRelease: 1000,
  minMakeup: 0,
  maxMakeup: 12,
  kneeDb: 6,
} as const;

export const DEFAULT_DYNAMICS_PARAMS: DynamicsParams = {
  threshold: -18.0,
  ratio: 3.0,
  attack: 12.0,
  release: 140,
  makeup: 2.0,
};

export const DB_AXIS_TICKS: readonly number[] = [0, -12, -24, -36, -48, -60];

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Evaluates steady-state soft-knee compressor gain reduction (positive dB value)
 * for a given input level in dBFS.
 */
export function evaluateGainReductionDb(
  inputDb: number,
  threshold: number,
  ratio: number,
  kneeDb: number = DYNAMICS_LIMITS.kneeDb
): number {
  if (ratio <= 1.001) return 0;
  const slope = 1 - 1 / ratio;
  const halfKnee = kneeDb * 0.5;
  const over = inputDb - threshold;

  if (over <= -halfKnee) {
    return 0;
  }
  if (over >= halfKnee) {
    return over * slope;
  }
  // Smooth quadratic soft-knee transition
  const x = over + halfKnee;
  return (slope * x * x) / (2 * kneeDb);
}

/**
 * Evaluates output level in dBFS given input level and current compressor parameters.
 */
export function evaluateCompressorOutputDb(
  inputDb: number,
  params: Pick<DynamicsParams, 'threshold' | 'ratio' | 'makeup'>
): number {
  const gr = evaluateGainReductionDb(inputDb, params.threshold, params.ratio);
  return clamp(inputDb - gr + params.makeup, DYNAMICS_LIMITS.minDb, DYNAMICS_LIMITS.maxDb + 2);
}

/** Normalized 0..1 mappers for studio-calibrated rotary knob curves */
export function thresholdToNorm(th: number): number {
  return clamp(
    (th - DYNAMICS_LIMITS.minThreshold) /
      (DYNAMICS_LIMITS.maxThreshold - DYNAMICS_LIMITS.minThreshold),
    0,
    1
  );
}

export function normToThreshold(norm: number): number {
  const val =
    DYNAMICS_LIMITS.minThreshold +
    clamp(norm, 0, 1) * (DYNAMICS_LIMITS.maxThreshold - DYNAMICS_LIMITS.minThreshold);
  return Math.round(val * 10) / 10;
}

export function ratioToNorm(ratio: number): number {
  const r = clamp(ratio, DYNAMICS_LIMITS.minRatio, DYNAMICS_LIMITS.maxRatio);
  return Math.log(r / DYNAMICS_LIMITS.minRatio) / Math.log(DYNAMICS_LIMITS.maxRatio / DYNAMICS_LIMITS.minRatio);
}

export function normToRatio(norm: number): number {
  const r =
    DYNAMICS_LIMITS.minRatio *
    Math.pow(DYNAMICS_LIMITS.maxRatio / DYNAMICS_LIMITS.minRatio, clamp(norm, 0, 1));
  return Math.round(r * 10) / 10;
}

export function attackToNorm(ms: number): number {
  const a = clamp(ms, DYNAMICS_LIMITS.minAttack, DYNAMICS_LIMITS.maxAttack);
  return Math.log(a / DYNAMICS_LIMITS.minAttack) / Math.log(DYNAMICS_LIMITS.maxAttack / DYNAMICS_LIMITS.minAttack);
}

export function normToAttack(norm: number): number {
  const a =
    DYNAMICS_LIMITS.minAttack *
    Math.pow(DYNAMICS_LIMITS.maxAttack / DYNAMICS_LIMITS.minAttack, clamp(norm, 0, 1));
  return a < 10 ? Math.round(a * 10) / 10 : Math.round(a);
}

export function releaseToNorm(ms: number): number {
  const r = clamp(ms, DYNAMICS_LIMITS.minRelease, DYNAMICS_LIMITS.maxRelease);
  return Math.log(r / DYNAMICS_LIMITS.minRelease) / Math.log(DYNAMICS_LIMITS.maxRelease / DYNAMICS_LIMITS.minRelease);
}

export function normToRelease(norm: number): number {
  const r =
    DYNAMICS_LIMITS.minRelease *
    Math.pow(DYNAMICS_LIMITS.maxRelease / DYNAMICS_LIMITS.minRelease, clamp(norm, 0, 1));
  return Math.round(r);
}

export function makeupToNorm(db: number): number {
  return clamp(
    (db - DYNAMICS_LIMITS.minMakeup) / (DYNAMICS_LIMITS.maxMakeup - DYNAMICS_LIMITS.minMakeup),
    0,
    1
  );
}

export function normToMakeup(norm: number): number {
  const val =
    DYNAMICS_LIMITS.minMakeup +
    clamp(norm, 0, 1) * (DYNAMICS_LIMITS.maxMakeup - DYNAMICS_LIMITS.minMakeup);
  return Math.round(val * 10) / 10;
}

/** Tabular numerical formatters */
export function formatDb(db: number, showPlus = false): string {
  const clean = Math.abs(db) < 0.05 ? 0 : db;
  const sign = clean < 0 ? '−' : clean > 0 && showPlus ? '+' : '';
  return `${sign}${Math.abs(clean).toFixed(1)} dB`;
}

export function formatRatio(ratio: number): string {
  return `${ratio.toFixed(1)} : 1`;
}

export function formatMs(ms: number): string {
  return ms < 10 ? `${ms.toFixed(1)} ms` : `${Math.round(ms)} ms`;
}
