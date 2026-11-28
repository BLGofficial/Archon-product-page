import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { DESIGN_TOKENS } from '../../config/design-tokens';
import { HarmonicsRevealState } from '../../animations/timelines/harmonicsTimeline';
import {
  clamp,
  computeFrequencyDistribution,
  computeHarmonicComponents,
  DEFAULT_HARMONICS_PARAMS,
  evaluateSaturationTransfer,
  formatPercent,
  FUNDAMENTAL_HZ,
  HARMONIC_MODE_META,
  HARMONIC_MODES,
  HarmonicMode,
  HarmonicsParams,
} from './harmonicsMath';
import { RotaryKnob } from '../EQCurve/RotaryKnob';

export interface HarmonicSpectrumVisualizerProps {
  reducedMotion?: boolean;
  /** Deterministic scroll reveal progress (defaults to fully revealed) */
  revealState?: HarmonicsRevealState;
  /** Optional showcase mode override during scroll entrance (cleared on user interaction) */
  showcaseMode?: HarmonicMode | null;
  /** Callback invoked when user interacts with any mode selector or knob */
  onUserInteract?: () => void;
  className?: string;
}

const FULL_REVEAL: HarmonicsRevealState = {
  fundamentalReveal: 1,
  harmonicsReveal: 1,
  colorMix: 1,
  distributionReveal: 1,
};

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpColor(hexA: string, hexB: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const f = clamp(t, 0, 1);
  const r = Math.round(r1 + (r2 - r1) * f);
  const g = Math.round(g1 + (g2 - g1) * f);
  const b = Math.round(b1 + (b2 - b1) * f);
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Interactive ARCHON Harmonics Visualization (Illustrative Web Demo).
 * Uses deterministic HTML5 Canvas rendering (redraws strictly on parameter/reveal changes
 * with zero idle RAF loops) for crisp, low-GPU spectral and transfer-curve visualization.
 */
export const HarmonicSpectrumVisualizer: React.FC<HarmonicSpectrumVisualizerProps> = ({
  reducedMotion = false,
  revealState = FULL_REVEAL,
  showcaseMode = null,
  onUserInteract,
  className = '',
}) => {
  const [params, setParams] = useState<HarmonicsParams>(DEFAULT_HARMONICS_PARAMS);
  const [hasInteracted, setHasInteracted] = useState<boolean>(false);

  const curveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const spectrumCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [resizeTick, setResizeTick] = useState(0);

  const activeParams = useMemo<HarmonicsParams>(() => {
    if (!showcaseMode || hasInteracted) return params;
    return { ...params, mode: showcaseMode };
  }, [params, showcaseMode, hasInteracted]);

  const effectiveReveal = reducedMotion ? FULL_REVEAL : revealState;

  const components = useMemo(() => computeHarmonicComponents(activeParams), [activeParams]);
  const distribution = useMemo(
    () => computeFrequencyDistribution(components, activeParams.warmth),
    [components, activeParams.warmth]
  );

  // Compute deterministic summary metrics for the telemetry readout
  const { evenSharePct, oddSharePct, harmonicIntensityPct } = useMemo(() => {
    let evenSum = 0;
    let oddSum = 0;
    for (let i = 1; i < components.length; i++) {
      if (components[i].isEven) evenSum += components[i].amplitude;
      else oddSum += components[i].amplitude;
    }
    const total = evenSum + oddSum;
    const evenPct = total > 0.001 ? Math.round((evenSum / total) * 100) : 50;
    const intensity = clamp(Math.round((total / 3.4) * 100), 0, 100);
    return {
      evenSharePct: evenPct,
      oddSharePct: 100 - evenPct,
      harmonicIntensityPct: intensity,
    };
  }, [components]);

  // Trigger clean deterministic canvas redraw on viewport resize
  useEffect(() => {
    const onResize = () => setResizeTick((t) => t + 1);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Canvas 1: Deterministic Nonlinear Saturation Transfer Curve
  useEffect(() => {
    const canvas = curveCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, rect.width);
    const height = Math.max(1, rect.height);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const { goldSignal, metallicAmber, spectrumCyan } = DESIGN_TOKENS.colors;

    const pad = 26;
    const plotW = width - pad * 2;
    const plotH = height - pad * 2;
    const cx = pad + plotW / 2;
    const cy = pad + plotH / 2;

    ctx.clearRect(0, 0, width, height);

    // Subtle recessed grid
    ctx.strokeStyle = 'rgba(242, 240, 233, 0.065)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const gx = pad + (plotW / 4) * i;
      const gy = pad + (plotH / 4) * i;
      ctx.beginPath();
      ctx.moveTo(gx, pad);
      ctx.lineTo(gx, pad + plotH);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(pad, gy);
      ctx.lineTo(pad + plotW, gy);
      ctx.stroke();
    }

    // Center axes
    ctx.strokeStyle = 'rgba(242, 240, 233, 0.16)';
    ctx.beginPath();
    ctx.moveTo(cx, pad);
    ctx.lineTo(cx, pad + plotH);
    ctx.moveTo(pad, cy);
    ctx.lineTo(pad + plotW, cy);
    ctx.stroke();

    // Linear 1:1 clean diagonal reference
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(242, 240, 233, 0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, pad + plotH);
    ctx.lineTo(pad + plotW, pad);
    ctx.stroke();
    ctx.restore();

    // Soft gold ambient glow beneath saturation curve
    const samples = 120;
    const drawCurve = (lineWidth: number, color: string, alpha: number) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();

      for (let i = 0; i <= samples; i++) {
        const xNorm = -1 + (i / samples) * 2;
        const yNorm = evaluateSaturationTransfer(xNorm, activeParams);
        const px = cx + xNorm * (plotW * 0.48);
        const py = cy - yNorm * (plotH * 0.46);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    };

    const revealAlpha = Math.max(0.25, effectiveReveal.fundamentalReveal);
    drawCurve(8, metallicAmber, 0.14 * revealAlpha);
    drawCurve(4, goldSignal, 0.34 * revealAlpha);
    drawCurve(2.2, goldSignal, 0.96 * revealAlpha);

    // Operating Bias Marker along transfer curve
    const biasXNorm = clamp(activeParams.bias / 100, -0.5, 0.5);
    const biasYNorm = evaluateSaturationTransfer(biasXNorm, activeParams);
    const bx = cx + biasXNorm * (plotW * 0.48);
    const by = cy - biasYNorm * (plotH * 0.46);

    ctx.beginPath();
    ctx.arc(bx, by, 7, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 200, 216, 0.18)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(bx, by, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = '#090909';
    ctx.strokeStyle = Math.abs(activeParams.bias) > 2 ? spectrumCyan : goldSignal;
    ctx.lineWidth = 1.8;
    ctx.fill();
    ctx.stroke();

    // Minimal corner engineering captions
    ctx.fillStyle = '#929292';
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('TRANSFER CURVE', pad + 4, pad - 8);
    ctx.textAlign = 'right';
    ctx.fillStyle = goldSignal;
    ctx.fillText(activeParams.mode.toUpperCase(), pad + plotW - 4, pad - 8);
  }, [activeParams, effectiveReveal.fundamentalReveal, resizeTick]);

  // Canvas 2: Deterministic Harmonic Overtone Spectrum + Frequency Distribution Strip
  useEffect(() => {
    const canvas = spectrumCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, rect.width);
    const height = Math.max(1, rect.height);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const { goldSignal } = DESIGN_TOKENS.colors;
    const padL = 44;
    const padR = 18;
    const padT = 24;
    const plotW = width - padL - padR;

    // Split vertical space: Upper 66% Harmonic Stems, Lower 26% Frequency Distribution
    const upperH = Math.round((height - padT - 34) * 0.68);
    const upperBottom = padT + upperH;
    const distTop = upperBottom + 32;
    const distH = Math.max(36, height - distTop - 22);

    ctx.clearRect(0, 0, width, height);

    // Upper Plot Frame & Horizontal dB Gridlines
    const dbLevels = [
      { label: '0 dB', norm: 0.04 },
      { label: '−20', norm: 0.28 },
      { label: '−40', norm: 0.52 },
      { label: '−60', norm: 0.76 },
      { label: '−80', norm: 1.0 },
    ];

    ctx.font = '9.5px "JetBrains Mono", monospace';
    dbLevels.forEach((lvl) => {
      const y = padT + lvl.norm * upperH;
      ctx.strokeStyle = lvl.norm === 0.04 ? 'rgba(242,240,233,0.14)' : 'rgba(242,240,233,0.065)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + plotW, y);
      ctx.stroke();

      ctx.fillStyle = '#929292';
      ctx.textAlign = 'right';
      ctx.fillText(lvl.label, padL - 7, y + 3);
    });

    // Logarithmic frequency mapping for harmonic stems (80 Hz -> 2200 Hz visual focus)
    const minLog = Math.log10(80);
    const maxLog = Math.log10(1600);
    const freqToX = (hz: number) => {
      const norm = (Math.log10(clamp(hz, 80, 1600)) - minLog) / (maxLog - minLog);
      return padL + 10 + norm * (plotW - 20);
    };

    // Vertical frequency grid ticks
    const tickHz = [100, 200, 300, 500, 800, 1200];
    tickHz.forEach((hz) => {
      const x = freqToX(hz);
      ctx.strokeStyle = 'rgba(242,240,233,0.05)';
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, upperBottom);
      ctx.stroke();

      ctx.fillStyle = '#929292';
      ctx.textAlign = 'center';
      ctx.fillText(hz >= 1000 ? `${(hz / 1000).toFixed(1)}k` : `${hz}`, x, upperBottom + 13);
    });

    // Draw Harmonic Components (f0 fundamental + H2..H12 overtones)
    const stemW = Math.max(4, Math.min(10, plotW / 44));
    components.forEach((comp) => {
      const isFundamental = comp.order === 1;
      const revealFactor = isFundamental
        ? effectiveReveal.fundamentalReveal
        : clamp((effectiveReveal.harmonicsReveal - (comp.order - 2) * 0.045) / 0.52, 0, 1);

      if (revealFactor <= 0.01) return;

      const x = freqToX(comp.freqHz);
      const barH = Math.max(4, comp.amplitude * upperH * 0.92 * revealFactor);
      const yTop = upperBottom - barH;

      // Interpolate smoothly from calibrated gold to full spectral color (Step 3)
      const resolvedColor = isFundamental
        ? goldSignal
        : lerpColor(goldSignal, comp.spectralColor, effectiveReveal.colorMix);

      // Subtle luminous halo behind fundamental & major overtones
      const grad = ctx.createLinearGradient(0, yTop, 0, upperBottom);
      grad.addColorStop(0, resolvedColor);
      grad.addColorStop(1, 'rgba(9, 9, 9, 0.08)');

      ctx.save();
      ctx.globalAlpha = isFundamental ? 0.96 : 0.86;
      ctx.fillStyle = grad;
      ctx.fillRect(x - stemW / 2, yTop, stemW, barH);

      // Crisp bright peak cap
      ctx.fillStyle = resolvedColor;
      ctx.fillRect(x - stemW / 2, yTop, stemW, 2.5);

      // Order label above major stems (f0, H2..H8)
      if (comp.order <= 8 && revealFactor > 0.55) {
        ctx.fillStyle = isFundamental ? goldSignal : '#D6D4CC';
        ctx.font = isFundamental
          ? '600 10px "JetBrains Mono", monospace'
          : '9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(comp.label, x, Math.max(padT + 9, yTop - 6));
      }
      ctx.restore();
    });

    // Upper Plot Section Caption
    ctx.fillStyle = '#929292';
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`HARMONIC OVERTONES (f₀ = ${FUNDAMENTAL_HZ} Hz)`, padL, padT - 8);

    // Lower Plot: Harmonic Feedback / Frequency Distribution Strip (Step 5)
    ctx.fillStyle = '#929292';
    ctx.font = '9.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('HARMONIC FEEDBACK · FREQUENCY DISTRIBUTION', padL, distTop - 6);

    ctx.strokeStyle = 'rgba(242,240,233,0.08)';
    ctx.strokeRect(padL, distTop, plotW, distH);

    const distReveal = effectiveReveal.distributionReveal;
    if (distReveal > 0.01) {
      const binCount = distribution.length;
      const binStep = plotW / binCount;
      const barWidth = Math.max(2, binStep - 1.5);

      for (let i = 0; i < binCount; i++) {
        const norm = i / (binCount - 1);
        const h = distribution[i] * (distH - 6) * distReveal;
        const bx = padL + i * binStep + 0.75;
        const by = distTop + distH - h;

        // Spectral gradient sweep across broadband frequency distribution
        const paletteIdx = clamp(Math.floor(norm * 10) + 1, 1, 11);
        const targetColor = components[paletteIdx]?.spectralColor ?? goldSignal;
        const barColor = lerpColor(goldSignal, targetColor, effectiveReveal.colorMix);

        ctx.fillStyle = barColor;
        ctx.globalAlpha = 0.78;
        ctx.fillRect(bx, by, barWidth, h);
      }
      ctx.globalAlpha = 1;
    }

    // Frequency Distribution Axis Markers
    ctx.fillStyle = '#7E7E7E';
    ctx.font = '9px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('60 Hz', padL, distTop + distH + 13);
    ctx.textAlign = 'center';
    ctx.fillText('1 kHz', padL + plotW * 0.48, distTop + distH + 13);
    ctx.textAlign = 'right';
    ctx.fillText('20 kHz', padL + plotW, distTop + distH + 13);
  }, [components, distribution, effectiveReveal, resizeTick]);

  const notifyInteract = useCallback(() => {
    if (!hasInteracted) setHasInteracted(true);
    onUserInteract?.();
  }, [hasInteracted, onUserInteract]);

  const updateParam = useCallback(
    <K extends keyof HarmonicsParams>(key: K, value: HarmonicsParams[K]) => {
      notifyInteract();
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [notifyInteract]
  );

  const handleReset = useCallback(() => {
    notifyInteract();
    setParams(DEFAULT_HARMONICS_PARAMS);
  }, [notifyInteract]);

  const modeMeta = HARMONIC_MODE_META[activeParams.mode];

  return (
    <div
      className={`harm-console-shell rounded-[var(--radius-lg)] archon-surface-elevated border border-[var(--border-metallic)] overflow-hidden shadow-[var(--shadow-deep)] ${className}`.trim()}
    >
      {/* Top Plugin Module Header matching ARCHON Harmonics Interface */}
      <div className="px-4 sm:px-6 py-4 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-4 bg-obsidian/70">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="w-[2px] h-5 bg-gold rounded-full" />
          <div className="flex items-baseline gap-3">
            <span className="font-display text-sm sm:text-base font-medium text-ink-primary tracking-[0.04em] uppercase">
              Harmonics
            </span>
            <span className="type-mono text-[10px] tracking-[0.16em] text-gold hidden sm:inline">
              03 · {activeParams.mode.toUpperCase()}
            </span>
          </div>
        </div>

        {/* Mode Selector Tabs (Tape / Tube / Transistor) + Reset */}
        <div className="flex items-center gap-2.5">
          <div
            role="tablist"
            aria-label="Harmonic saturation visual mode"
            className="inline-flex items-center p-0.5 rounded-[var(--radius-sm)] bg-obsidian border border-[var(--border-subtle)]"
          >
            {HARMONIC_MODES.map((m) => {
              const active = activeParams.mode === m;
              return (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => updateParam('mode', m)}
                  className={`px-3 sm:px-3.5 py-1.5 min-h-[38px] rounded-[3px] text-xs font-medium transition-all cursor-pointer ${
                    active
                      ? 'bg-gold/15 text-gold border border-[var(--border-metallic-gold)] shadow-[var(--glow-gold-subtle)]'
                      : 'text-ink-secondary hover:text-ink-primary border border-transparent'
                  }`}
                >
                  {m}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleReset}
            title="Reset Harmonics controls"
            aria-label="Reset Harmonics parameters to default"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-obsidian text-[11px] type-mono text-ink-secondary hover:text-gold hover:border-[var(--border-metallic-gold)] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>

      {/* Main Dual-Canvas Display: Left Saturation Transfer Curve + Right Overtone Spectrum & Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 bg-[var(--color-surface-deep)]">
        {/* Left: Nonlinear Transfer Curve Canvas */}
        <div className="lg:col-span-5 p-4 sm:p-5 border-b lg:border-b-0 lg:border-r border-[var(--border-hairline)] flex flex-col justify-between gap-4">
          <div className="relative w-full aspect-[4/3] min-h-[230px]">
            <canvas
              ref={curveCanvasRef}
              aria-label={`${activeParams.mode} nonlinear transfer curve at ${activeParams.drive}% drive`}
              className="w-full h-full block"
            />
          </div>

          {/* Active Mode Character Summary + Illustrative Telemetry */}
          <div className="rounded-[var(--radius-md)] bg-obsidian border border-[var(--border-hairline)] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-xs font-medium text-gold uppercase tracking-[0.08em]">
                {activeParams.mode} Character
              </span>
              <span className="type-mono text-[11px] text-cyan-signal">
                Intensity {harmonicIntensityPct}%
              </span>
            </div>
            <p className="text-xs text-ink-secondary leading-relaxed">{modeMeta.emphasis}</p>
            <div className="pt-2 border-t border-[var(--border-hairline)] flex items-center justify-between text-[11px] type-mono">
              <span className="text-ink-secondary">
                Even Order: <span className="text-ink-primary">{evenSharePct}%</span>
              </span>
              <span className="text-ink-secondary">
                Odd Order: <span className="text-ink-primary">{oddSharePct}%</span>
              </span>
            </div>
          </div>
        </div>

        {/* Right: Harmonic Overtones & Frequency Distribution Canvas */}
        <div className="lg:col-span-7 p-4 sm:p-5">
          <div className="relative w-full h-[270px] sm:h-[340px] lg:h-[380px]">
            <canvas
              ref={spectrumCanvasRef}
              aria-label={`Harmonic overtone spectrum and frequency distribution in ${activeParams.mode} mode`}
              className="w-full h-full block"
            />
          </div>
        </div>
      </div>

      {/* Bottom Hardware Control Deck: Mode Strip + 4 Rotary Controls */}
      <div className="harm-control-deck px-4 sm:px-6 py-5 border-t border-[var(--border-hairline)] bg-obsidian/85">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-center">
          <RotaryKnob
            label="Drive"
            normalizedValue={activeParams.drive / 100}
            displayValue={formatPercent(activeParams.drive)}
            defaultNormalized={DEFAULT_HARMONICS_PARAMS.drive / 100}
            onInteractStart={notifyInteract}
            onChangeNormalized={(n) => updateParam('drive', Math.round(n * 100))}
          />

          <RotaryKnob
            label="Warmth"
            normalizedValue={activeParams.warmth / 100}
            displayValue={formatPercent(activeParams.warmth)}
            defaultNormalized={DEFAULT_HARMONICS_PARAMS.warmth / 100}
            onInteractStart={notifyInteract}
            onChangeNormalized={(n) => updateParam('warmth', Math.round(n * 100))}
          />

          <RotaryKnob
            label="Wet/Dry Mix"
            normalizedValue={activeParams.mix / 100}
            displayValue={formatPercent(activeParams.mix)}
            defaultNormalized={DEFAULT_HARMONICS_PARAMS.mix / 100}
            onInteractStart={notifyInteract}
            onChangeNormalized={(n) => updateParam('mix', Math.round(n * 100))}
          />

          <RotaryKnob
            label="Bias"
            normalizedValue={(activeParams.bias + 50) / 100}
            displayValue={formatPercent(activeParams.bias, true)}
            bipolar
            defaultNormalized={0.5}
            onInteractStart={notifyInteract}
            onChangeNormalized={(n) => updateParam('bias', Math.round(n * 100 - 50))}
          />
        </div>
      </div>

      {/* Bottom Status Rail & Explicit Illustrative Disclosure */}
      <div className="px-4 sm:px-6 py-2.5 border-t border-[var(--border-hairline)] bg-[var(--color-surface-deep)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] type-mono">
        <div className="flex items-center gap-2 text-ink-secondary">
          <span>Mode:</span>
          <span className="text-gold">{activeParams.mode}</span>
          <span aria-hidden="true" className="text-ink-primary/20">·</span>
          <span className="text-ink-secondary">{modeMeta.subtitle}</span>
        </div>

        <span className="text-ink-secondary">
          Illustrative web visualization — browser controls do not operate the ARCHON VST3 DSP
        </span>
      </div>
    </div>
  );
};
