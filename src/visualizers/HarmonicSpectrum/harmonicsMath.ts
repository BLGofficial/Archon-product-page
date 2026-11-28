export type HarmonicMode = 'Tape' | 'Tube' | 'Transistor';

export interface HarmonicsParams {
  mode: HarmonicMode;
  drive: number; // 0 .. 100 (%)
  warmth: number; // 0 .. 100 (%)
  mix: number; // 0 .. 100 (%)
  bias: number; // -50 .. +50 (%)
}

export const HARMONIC_MODES: readonly HarmonicMode[] = ['Tape', 'Tube', 'Transistor'];

export const DEFAULT_HARMONICS_PARAMS: HarmonicsParams = {
  mode: 'Tape',
  drive: 48,
  warmth: 56,
  mix: 75,
  bias: 12,
};

export const HARMONIC_MODE_META: Record<
  HarmonicMode,
  { subtitle: string; emphasis: string }
> = {
  Tape: {
    subtitle: 'Smooth symmetric magnetic saturation',
    emphasis: 'Odd-harmonic cohesion (3rd / 5th) with gentle high-end rounding',
  },
  Tube: {
    subtitle: 'Warm asymmetric triode coloration',
    emphasis: 'Rich even-order overtones (2nd / 4th) with soft dynamic bloom',
  },
  Transistor: {
    subtitle: 'Focused solid-state harmonic edge',
    emphasis: 'Extended upper-order presence and tight transient contour',
  },
};

export interface HarmonicComponent {
  order: number; // 1 = fundamental, 2..12 = harmonics
  label: string;
  freqHz: number;
  amplitude: number; // 0..1 normalized visual intensity
  db: number; // -90 .. 0 dB
  isEven: boolean;
  spectralColor: string;
}

export const FUNDAMENTAL_HZ = 100;

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Deterministic nonlinear transfer curve y = f(x) for x in [-1, 1].
 * Reflects distinct visual transfer geometry across Tape, Tube, and Transistor modes.
 */
export function evaluateSaturationTransfer(x: number, params: HarmonicsParams): number {
  const driveNorm = clamp(params.drive / 100, 0, 1);
  const warmthNorm = clamp(params.warmth / 100, 0, 1);
  const mixNorm = clamp(params.mix / 100, 0, 1);
  const biasOffset = clamp(params.bias / 100, -0.5, 0.5) * 0.48;

  const gain = 1 + driveNorm * 4.2;
  const shifted = x + biasOffset;

  let shaped: number;

  if (params.mode === 'Tape') {
    // Smooth symmetric magnetic S-curve with gentle rounding
    const k = gain * (0.85 + warmthNorm * 0.35);
    const refBias = Math.tanh(k * biasOffset);
    shaped = (Math.tanh(k * shifted) - refBias) / Math.max(0.25, Math.tanh(k));
  } else if (params.mode === 'Tube') {
    // Asymmetric triode curve: softer positive compression, firmer negative tail
    const k = gain * (0.9 + warmthNorm * 0.3);
    const asym = 0.24 + Math.abs(biasOffset) * 0.5;
    const evalTube = (v: number) =>
      v >= 0 ? Math.tanh(k * v * (1 + asym)) : Math.tanh(k * v * (1 - asym * 0.45));
    const zeroVal = evalTube(biasOffset);
    const normScale = Math.max(0.3, (Math.abs(evalTube(1)) + Math.abs(evalTube(-1))) * 0.5);
    shaped = (evalTube(shifted) - zeroVal) / normScale;
  } else {
    // Transistor: cleaner linear core breaking into a crisper solid-state knee
    const k = gain * (1.2 + (1 - warmthNorm) * 0.5);
    const evalTrans = (v: number) => {
      const scaled = v * k;
      return scaled / Math.pow(1 + Math.pow(Math.abs(scaled), 2.4), 1 / 2.4);
    };
    const zeroVal = evalTrans(biasOffset);
    const normScale = Math.max(0.3, Math.abs(evalTrans(1)));
    shaped = (evalTrans(shifted) - zeroVal) / normScale;
  }

  const blended = x * (1 - mixNorm) + clamp(shaped, -1, 1) * mixNorm;
  return clamp(blended, -1, 1);
}

/**
 * Calibrated spectral color palette inspired by the supplied ARCHON Harmonics screenshot
 * (warm gold/amber fundamental -> coral/amber low harmonics -> emerald/cyan mids -> violet highs).
 */
export function getSpectralColorForOrder(order: number): string {
  const palette: readonly string[] = [
    '#FACD68', // H1 Fundamental (Gold Signal)
    '#E87A4A', // H2 Warm Amber-Coral
    '#E8B44C', // H3 Luminous Amber
    '#B6D452', // H4 Chartreuse Gold
    '#4CD68A', // H5 Emerald
    '#00C8D8', // H6 Spectrum Cyan
    '#1CB0E8', // H7 Cerulean Cyan
    '#4E88F0', // H8 Cobalt
    '#796EE8', // H9 Indigo
    '#9E62E2', // H10 Violet
    '#C45EC8', // H11 Magenta-Violet
    '#D9A441', // H12 Metallic Amber upper tail
  ];
  return palette[clamp(order - 1, 0, palette.length - 1)];
}

/**
 * Deterministically computes harmonic amplitudes H1..H12 directly from mode, Drive, Warmth, Mix, and Bias.
 */
export function computeHarmonicComponents(params: HarmonicsParams): HarmonicComponent[] {
  const drive = clamp(params.drive / 100, 0, 1);
  const warmth = clamp(params.warmth / 100, 0, 1);
  const mix = clamp(params.mix / 100, 0, 1);
  const biasMag = Math.abs(clamp(params.bias / 50, -1, 1)); // 0..1

  const effectiveEnergy = (0.12 + drive * 0.88) * mix;

  const components: HarmonicComponent[] = [];

  for (let n = 1; n <= 12; n++) {
    const freqHz = FUNDAMENTAL_HZ * n;
    const isEven = n % 2 === 0;

    if (n === 1) {
      components.push({
        order: 1,
        label: 'f₀',
        freqHz,
        amplitude: 0.96,
        db: -1.5,
        isEven: false,
        spectralColor: getSpectralColorForOrder(1),
      });
      continue;
    }

    // Mode-specific harmonic profile weights
    let modeWeight: number;
    let decayPower: number;

    if (params.mode === 'Tape') {
      // Tape emphasizes odd harmonics (3rd, 5th) with warm high-order rolloff
      modeWeight = isEven ? 0.28 + biasMag * 0.52 : 0.92;
      decayPower = 1.45 + warmth * 0.65;
    } else if (params.mode === 'Tube') {
      // Tube emphasizes rich even-order warmth (2nd, 4th) + smooth odd body
      modeWeight = isEven ? 0.95 + biasMag * 0.28 : 0.58;
      decayPower = 1.25 + warmth * 0.55;
    } else {
      // Transistor extends upper harmonic spectrum with crisp presence
      modeWeight = isEven ? 0.52 + biasMag * 0.45 : 0.88;
      decayPower = 0.88 + warmth * 0.45;
    }

    // Warmth gently tilts lower harmonics up and tames harsh upper partials
    const tilt =
      n <= 4
        ? 0.88 + warmth * 0.28
        : Math.max(0.22, 1.12 - warmth * 0.52 * ((n - 4) / 8));

    const orderDecay = 1 / Math.pow(n - 0.65, decayPower);
    const rawAmp = effectiveEnergy * modeWeight * tilt * orderDecay * 1.65;
    const amplitude = clamp(rawAmp, 0.01, 0.88);
    const db = clamp(-78 + amplitude * 74, -84, -4);

    components.push({
      order: n,
      label: `H${n}`,
      freqHz,
      amplitude,
      db,
      isEven,
      spectralColor: getSpectralColorForOrder(n),
    });
  }

  return components;
}

/**
 * Generates deterministic 48-bin frequency distribution curve representing harmonic feedback density.
 */
export function computeFrequencyDistribution(
  components: readonly HarmonicComponent[],
  warmth: number
): number[] {
  const bins = 48;
  const warmthNorm = clamp(warmth / 100, 0, 1);
  const dist: number[] = new Array(bins).fill(0);

  for (let i = 0; i < bins; i++) {
    const norm = i / (bins - 1); // 0..1 across log frequency
    const freq = 60 * Math.pow(20000 / 60, norm);

    let energy = 0.04;
    for (let c = 0; c < components.length; c++) {
      const comp = components[c];
      const octDist = Math.log2(freq / comp.freqHz);
      const spread = 0.34 + (1 - warmthNorm) * 0.12;
      energy += comp.amplitude * Math.exp(-(octDist * octDist) / (2 * spread * spread)) * 0.62;
    }
    dist[i] = clamp(energy, 0.04, 1);
  }
  return dist;
}

export function formatPercent(val: number, signed = false): string {
  const rounded = Math.round(val);
  if (signed) {
    return `${rounded > 0 ? '+' : rounded < 0 ? '−' : ''}${Math.abs(rounded)}%`;
  }
  return `${rounded}%`;
}
