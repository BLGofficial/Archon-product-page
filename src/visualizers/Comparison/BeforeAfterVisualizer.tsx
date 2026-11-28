import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GripVertical } from 'lucide-react';
import { DESIGN_TOKENS } from '../../config/design-tokens';
import { createVisibilityRafLoop } from '../../utils/rafVisibilityLoop';

export interface BeforeAfterVisualizerProps {
  reducedMotion?: boolean;
  /** Optional scroll-entrance slider preview position (0..100), cleared immediately on user drag */
  previewSplitPct?: number | null;
  /** Fires the moment the visitor drags, clicks, or adjusts the slider */
  onUserInteract?: () => void;
  className?: string;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

const FREQ_LABELS = [
  { norm: 0.0, label: '20 Hz' },
  { norm: 0.23, label: '100' },
  { norm: 0.46, label: '500' },
  { norm: 0.56, label: '1k' },
  { norm: 0.79, label: '5k' },
  { norm: 0.9, label: '10k' },
  { norm: 1.0, label: '20k Hz' },
] as const;

/**
 * Deterministic simulated spectrum value (0..1) for BEFORE (unprocessed) vs AFTER (illustrative master).
 * Strictly illustrative visual comparison data — no live audio processing.
 */
function sampleSpectrum(norm: number, t: number, mode: 'before' | 'after'): number {
  const ripple =
    0.036 * Math.sin(norm * 58 + t * 1.9) +
    0.024 * Math.sin(norm * 124 - t * 2.6 + 1.1) +
    0.016 * Math.cos(norm * 210 + t * 3.4);

  if (mode === 'before') {
    // Uneven raw mix profile: loose low-sub swell, boxy 250-400 Hz bump, recessed upper presence
    const subSwell = 0.52 * Math.exp(-Math.pow((norm - 0.14) / 0.12, 2));
    const lowMidMud = 0.44 * Math.exp(-Math.pow((norm - 0.36) / 0.11, 2));
    const upperDip = -0.1 * Math.exp(-Math.pow((norm - 0.66) / 0.13, 2));
    const body = 0.26 * Math.exp(-Math.pow((norm - 0.52) / 0.32, 2));
    const rawFluctuation = 0.055 * Math.sin(t * 2.2 + norm * 9.5);
    return clamp(subSwell + lowMidMud + body + upperDip + ripple * 1.35 + rawFluctuation, 0.04, 0.9);
  }

  // Organized illustrative mastered contour: balanced low foundation, even mid clarity, controlled top presence
  const lowFoundation = 0.58 * Math.exp(-Math.pow((norm - 0.2) / 0.18, 2));
  const midClarity = 0.46 * Math.exp(-Math.pow((norm - 0.5) / 0.24, 2));
  const topSheen = 0.32 * Math.exp(-Math.pow((norm - 0.8) / 0.2, 2));
  const controlledPulse = 0.028 * Math.sin(t * 1.85 + norm * 5.2);
  return clamp(lowFoundation + midClarity + topSheen + ripple * 0.78 + controlledPulse, 0.08, 0.86);
}

/**
 * Deterministic simulated bidirectional waveform amplitude (0..1) for BEFORE vs AFTER.
 */
function sampleWaveform(norm: number, t: number, mode: 'before' | 'after'): number {
  const pos = norm * 16 - t * 1.15;
  const beat = Math.abs(Math.sin(pos * Math.PI * 0.5));
  const transient = Math.pow(beat, 6.5);
  const body =
    0.34 +
    0.22 * Math.sin(pos * 2.7) +
    0.14 * Math.cos(pos * 5.3 + 0.6) +
    0.09 * Math.sin(pos * 11.2);

  if (mode === 'before') {
    // Wider raw crest factor: quiet average body with sharp uneven transient spikes
    return clamp(body * 0.46 + transient * 0.58, 0.06, 0.96);
  }

  // Cohesive illustrative mastered envelope: fuller body density with framed peak ceiling
  const dense = body * 0.8 + transient * 0.38;
  // Soft ceiling framing around 0.76 of plot half-height
  return clamp(Math.min(0.76, dense * 0.92), 0.16, 0.76);
}

/**
 * Split-Screen BEFORE / AFTER Visual Comparison Interface for ARCHON.
 * - Draggable gold comparison divider revealing Unprocessed (Left) vs Illustrative Master (Right)
 * - Synchronized Canvas Spectrum (top) and Waveform Representation (bottom)
 * - Strictly simulated visualization data with clear labeling and zero fake audio controls
 */
export const BeforeAfterVisualizer: React.FC<BeforeAfterVisualizerProps> = ({
  reducedMotion = false,
  previewSplitPct = null,
  onUserInteract,
  className = '',
}) => {
  const [splitPct, setSplitPct] = useState<number>(50);
  const [hasInteracted, setHasInteracted] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const staticRedrawRef = useRef<(() => void) | null>(null);

  const effectiveSplit =
    previewSplitPct !== null && !hasInteracted && !reducedMotion
      ? clamp(previewSplitPct, 5, 95)
      : splitPct;

  const splitRef = useRef<number>(effectiveSplit);
  useEffect(() => {
    splitRef.current = effectiveSplit;
  }, [effectiveSplit]);

  const notifyInteract = useCallback(() => {
    if (!hasInteracted) setHasInteracted(true);
    onUserInteract?.();
  }, [hasInteracted, onUserInteract]);

  const updateSplitFromClientX = useCallback(
    (clientX: number) => {
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0) return;
      const pct = clamp(((clientX - rect.left) / rect.width) * 100, 4, 96);
      setSplitPct(Math.round(pct * 10) / 10);
    },
    []
  );

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Allow natural vertical touch scrolling anywhere outside the gold slider handle
    if (e.pointerType === 'touch') return;
    e.preventDefault();
    notifyInteract();
    setIsDragging(true);
    updateSplitFromClientX(e.clientX);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleHandlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.preventDefault();
    notifyInteract();
    setIsDragging(true);
    updateSplitFromClientX(e.clientX);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    updateSplitFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
  };

  const handleSliderKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 1 : 5;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      notifyInteract();
      setSplitPct((prev) => clamp(prev - step, 4, 96));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      notifyInteract();
      setSplitPct((prev) => clamp(prev + step, 4, 96));
    } else if (e.key === 'Home') {
      e.preventDefault();
      notifyInteract();
      setSplitPct(4);
    } else if (e.key === 'End') {
      e.preventDefault();
      notifyInteract();
      setSplitPct(96);
    }
  };

  // Synchronized Dual-Band Split-Screen Canvas (Spectrum Top + Waveform Bottom)
  useEffect(() => {
    const canvas = canvasRef.current;
    const stageEl = stageRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { goldSignal, metallicAmber, spectrumCyan } = DESIGN_TOKENS.colors;

    let width = 0;
    let height = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawStage = (t: number) => {
      ctx.clearRect(0, 0, width, height);

      const splitX = (clamp(splitRef.current, 0, 100) / 100) * width;
      const padX = 20;
      const padT = 18;
      const padB = 22;
      const plotW = Math.max(10, width - padX * 2);

      // Split vertical real estate: Top 55% Spectrum, Bottom 38% Waveform
      const specTop = padT;
      const specH = Math.round((height - padT - padB) * 0.54);
      const specBottom = specTop + specH;

      const waveTop = specBottom + 28;
      const waveH = Math.max(60, height - waveTop - padB);
      const waveMidY = waveTop + waveH * 0.5;

      // Helper to render one complete side ('before' or 'after') inside its clipped horizontal half
      const renderHalf = (mode: 'before' | 'after', clipLeft: number, clipWidth: number) => {
        if (clipWidth <= 0.5) return;

        ctx.save();
        ctx.beginPath();
        ctx.rect(clipLeft, 0, clipWidth, height);
        ctx.clip();

        // Subtle panel background tonal differentiation
        ctx.fillStyle = mode === 'before' ? 'rgba(9, 9, 9, 0.96)' : 'rgba(12, 14, 16, 0.98)';
        ctx.fillRect(0, 0, width, height);

        if (mode === 'after') {
          const glow = ctx.createRadialGradient(
            width * 0.72,
            specTop + specH * 0.45,
            10,
            width * 0.72,
            specTop + specH * 0.45,
            width * 0.55
          );
          glow.addColorStop(0, 'rgba(0, 200, 216, 0.08)');
          glow.addColorStop(0.6, 'rgba(250, 205, 104, 0.03)');
          glow.addColorStop(1, 'rgba(9, 9, 9, 0)');
          ctx.fillStyle = glow;
          ctx.fillRect(0, 0, width, height);
        }

        // Calibration grids for both Spectrum and Waveform plots
        ctx.strokeStyle = 'rgba(242, 240, 233, 0.06)';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
          const gy = specTop + (specH / 4) * i;
          ctx.beginPath();
          ctx.moveTo(padX, gy);
          ctx.lineTo(padX + plotW, gy);
          ctx.stroke();
        }
        FREQ_LABELS.forEach((f) => {
          const gx = padX + f.norm * plotW;
          ctx.beginPath();
          ctx.moveTo(gx, specTop);
          ctx.lineTo(gx, specBottom);
          ctx.stroke();
        });

        // --- UPPER PLOT: SIMULATED CYAN SPECTRUM ---
        const specBins = 140;
        const specGrad = ctx.createLinearGradient(0, specTop, 0, specBottom);
        if (mode === 'before') {
          specGrad.addColorStop(0, 'rgba(0, 200, 216, 0.22)');
          specGrad.addColorStop(1, 'rgba(0, 200, 216, 0.02)');
        } else {
          specGrad.addColorStop(0, 'rgba(0, 200, 216, 0.46)');
          specGrad.addColorStop(0.55, 'rgba(0, 200, 216, 0.22)');
          specGrad.addColorStop(1, 'rgba(0, 200, 216, 0.03)');
        }

        ctx.beginPath();
        ctx.moveTo(padX, specBottom);
        for (let i = 0; i <= specBins; i++) {
          const norm = i / specBins;
          const val = sampleSpectrum(norm, t, mode);
          const x = padX + norm * plotW;
          const y = specBottom - val * (specH - 8);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(padX + plotW, specBottom);
        ctx.closePath();
        ctx.fillStyle = specGrad;
        ctx.fill();

        // Crisp spectral upper ridge
        ctx.beginPath();
        for (let i = 0; i <= specBins; i++) {
          const norm = i / specBins;
          const val = sampleSpectrum(norm, t, mode);
          const x = padX + norm * plotW;
          const y = specBottom - val * (specH - 8);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = mode === 'before' ? 'rgba(130, 174, 184, 0.72)' : spectrumCyan;
        ctx.lineWidth = mode === 'before' ? 1.25 : 1.7;
        ctx.stroke();

        // Subtle gold target contour guide on AFTER side
        if (mode === 'after') {
          ctx.beginPath();
          for (let i = 0; i <= 80; i++) {
            const norm = i / 80;
            const guide =
              0.56 * Math.exp(-Math.pow((norm - 0.22) / 0.22, 2)) +
              0.44 * Math.exp(-Math.pow((norm - 0.54) / 0.26, 2)) +
              0.28 * Math.exp(-Math.pow((norm - 0.84) / 0.22, 2));
            const x = padX + norm * plotW;
            const y = specBottom - clamp(guide, 0.12, 0.84) * (specH - 8);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = goldSignal;
          ctx.globalAlpha = 0.65;
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // --- LOWER PLOT: SIMULATED WAVEFORM REPRESENTATION ---
        ctx.strokeStyle = 'rgba(242, 240, 233, 0.12)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padX, waveMidY);
        ctx.lineTo(padX + plotW, waveMidY);
        ctx.stroke();

        // Gold ceiling framing guides on AFTER side
        if (mode === 'after') {
          const ceilOffset = waveH * 0.5 * 0.78;
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = metallicAmber;
          ctx.globalAlpha = 0.52;
          ctx.beginPath();
          ctx.moveTo(padX, waveMidY - ceilOffset);
          ctx.lineTo(padX + plotW, waveMidY - ceilOffset);
          ctx.moveTo(padX, waveMidY + ceilOffset);
          ctx.lineTo(padX + plotW, waveMidY + ceilOffset);
          ctx.stroke();
          ctx.restore();
        }

        // Mirrored vertical waveform bars
        const waveBars = Math.min(180, Math.max(90, Math.floor(plotW / 4.2)));
        const barStep = plotW / waveBars;
        const barW = Math.max(1.5, barStep - 1.5);

        for (let i = 0; i < waveBars; i++) {
          const norm = i / (waveBars - 1);
          const amp = sampleWaveform(norm, t, mode);
          const halfH = amp * (waveH * 0.46);
          const bx = padX + i * barStep;

          if (mode === 'before') {
            ctx.fillStyle = amp > 0.72 ? 'rgba(146, 178, 186, 0.7)' : 'rgba(0, 200, 216, 0.28)';
          } else {
            ctx.fillStyle = amp > 0.68 ? 'rgba(250, 205, 104, 0.72)' : 'rgba(0, 200, 216, 0.72)';
          }
          ctx.fillRect(bx, waveMidY - halfH, barW, halfH * 2);
        }

        // Frequency axis labels along seam between plots
        ctx.font = '9.5px "JetBrains Mono", monospace';
        ctx.fillStyle = '#8C8C8C';
        FREQ_LABELS.forEach((f) => {
          const x = padX + f.norm * plotW;
          ctx.textAlign = f.norm === 0 ? 'left' : f.norm === 1 ? 'right' : 'center';
          ctx.fillText(f.label, x, specBottom + 14);
        });

        ctx.restore();
      };

      // Left half = Unprocessed BEFORE; Right half = Illustrative Master AFTER
      renderHalf('before', 0, splitX);
      renderHalf('after', splitX, width - splitX);
    };

    resize();
    drawStage(1.6);

    if (reducedMotion) {
      const redrawStatic = () => drawStage(1.6);
      staticRedrawRef.current = redrawStatic;
      const onResizeStatic = () => {
        resize();
        redrawStatic();
      };
      window.addEventListener('resize', onResizeStatic);
      return () => {
        staticRedrawRef.current = null;
        window.removeEventListener('resize', onResizeStatic);
      };
    }

    const onResize = () => resize();
    window.addEventListener('resize', onResize);

    const startTime = performance.now();
    const stopLoop = createVisibilityRafLoop({
      element: stageEl ?? canvas,
      rootMargin: '120px 0px',
      onFrame: (now) => {
        drawStage((now - startTime) * 0.001);
      },
    });

    return () => {
      staticRedrawRef.current = null;
      stopLoop();
      window.removeEventListener('resize', onResize);
    };
  }, [reducedMotion]);

  // Redraw static comparison canvas immediately when slider moves under reducedMotion
  useEffect(() => {
    if (!reducedMotion) return;
    staticRedrawRef.current?.();
  }, [reducedMotion, effectiveSplit]);

  const beforeEmphasis = effectiveSplit >= 55;
  const afterEmphasis = effectiveSplit <= 45;

  return (
    <div
      className={`comp-console-shell rounded-[var(--radius-lg)] archon-surface-elevated border border-[var(--border-metallic)] overflow-hidden shadow-[var(--shadow-deep)] ${className}`.trim()}
    >
      {/* Top Large Readable Comparison Header */}
      <div className="px-4 sm:px-6 py-4 border-b border-[var(--border-hairline)] bg-obsidian/85 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="font-display text-sm sm:text-base font-semibold tracking-[0.06em] text-ink-secondary">
            BEFORE
          </span>
          <span aria-hidden="true" className="text-ink-primary/25">/</span>
          <span className="font-display text-sm sm:text-base font-semibold tracking-[0.06em] text-gold">
            AFTER
          </span>
          <span className="hidden md:inline-block type-mono text-[10px] tracking-[0.16em] text-ink-secondary uppercase ml-2">
            Simulated Visual Signal Comparison
          </span>
        </div>

        {/* Quick Split Position Controls (Zero fake audio playback) */}
        <div className="inline-flex items-center p-0.5 rounded-[var(--radius-sm)] bg-[var(--color-surface-deep)] border border-[var(--border-subtle)] text-[11px] type-mono">
          {[
            { label: 'Before', value: 92 },
            { label: '50 / 50', value: 50 },
            { label: 'After', value: 8 },
          ].map((btn) => {
            const active = Math.abs(effectiveSplit - btn.value) <= 6;
            return (
              <button
                key={btn.label}
                type="button"
                onClick={() => {
                  notifyInteract();
                  setSplitPct(btn.value);
                }}
                className={`px-3 py-1.5 min-h-[36px] rounded-[2px] transition-colors cursor-pointer ${
                  active
                    ? 'bg-gold/15 text-gold border border-[var(--border-metallic-gold)]'
                    : 'text-ink-secondary hover:text-ink-primary border border-transparent'
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Split-Screen Stage */}
      <div
        ref={stageRef}
        onPointerDown={handleStagePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative w-full h-[280px] sm:h-[380px] md:h-[430px] lg:h-[470px] bg-obsidian select-none touch-pan-y md:cursor-ew-resize overflow-hidden"
      >
        {/* Synchronized Spectrum + Waveform Split Canvas */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="w-full h-full block"
        />

        {/* Large Readable Left Panel Label: BEFORE */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-4 left-4 sm:top-5 sm:left-6 z-10 transition-opacity duration-200"
          style={{ opacity: effectiveSplit > 18 ? 1 : 0.25 }}
        >
          <div className="px-3 py-1.5 rounded-[var(--radius-sm)] bg-obsidian/92 border border-[var(--border-subtle)]">
            <div className="font-display text-xs sm:text-sm font-semibold tracking-[0.12em] text-ink-primary uppercase">
              BEFORE
            </div>
            <div className="type-mono text-[10px] text-ink-secondary mt-0.5">
              Unprocessed Demo Signal
            </div>
          </div>
        </div>

        {/* Large Readable Right Panel Label: AFTER */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-4 right-4 sm:top-5 sm:right-6 z-10 text-right transition-opacity duration-200"
          style={{ opacity: effectiveSplit < 82 ? 1 : 0.25 }}
        >
          <div className="px-3 py-1.5 rounded-[var(--radius-sm)] bg-obsidian/94 border border-[var(--border-metallic-gold)]">
            <div className="font-display text-xs sm:text-sm font-semibold tracking-[0.12em] text-gold uppercase">
              AFTER
            </div>
            <div className="type-mono text-[10px] text-cyan-signal mt-0.5">
              Illustrative Mastered Signal
            </div>
          </div>
        </div>

        {/* Subtle Plot Section Micro-Captions */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[42%] left-6 z-10 text-[9.5px] type-mono tracking-[0.14em] text-ink-secondary/80 uppercase hidden sm:block"
        >
          Simulated Spectrum (20 Hz – 20 kHz)
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 left-6 z-10 text-[9.5px] type-mono tracking-[0.14em] text-ink-secondary/80 uppercase hidden sm:block"
        >
          Simulated Waveform Envelope
        </div>

        {/* Draggable Gold Comparison Divider Line & Metallic Handle */}
        <div
          role="slider"
          tabIndex={0}
          aria-label="Before and After visual comparison slider"
          aria-valuemin={4}
          aria-valuemax={96}
          aria-valuenow={Math.round(effectiveSplit)}
          aria-valuetext={`${Math.round(effectiveSplit)}% Before, ${Math.round(100 - effectiveSplit)}% After`}
          onPointerDown={handleHandlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={handleSliderKeyDown}
          className="absolute inset-y-0 z-20 w-14 -ml-7 flex items-center justify-center focus:outline-none touch-none cursor-ew-resize group"
          style={{ left: `${effectiveSplit}%` }}
        >
          {/* Crisp Gold Vertical Indicator Line */}
          <div
            aria-hidden="true"
            className="w-[2px] h-full bg-gradient-to-b from-gold/80 via-gold to-gold/80 shadow-[0_0_16px_rgba(250,205,104,0.6)]"
          />

          {/* Tactile Brushed Gold/Obsidian Drag Handle (44x44 touch target) */}
          <div
            aria-hidden="true"
            className={`absolute top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-obsidian border-2 border-gold flex items-center justify-center shadow-[0_0_24px_rgba(250,205,104,0.35)] transition-transform ${
              isDragging ? 'scale-110' : 'group-hover:scale-105 group-focus-visible:ring-2 group-focus-visible:ring-gold'
            }`}
          >
            <GripVertical className="w-4 h-4 text-gold" />
          </div>
        </div>
      </div>

      {/* Synchronized Structural Comparison Readout Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 border-t border-[var(--border-hairline)] bg-obsidian/80">
        <div
          className={`px-5 py-4 border-b md:border-b-0 md:border-r border-[var(--border-hairline)] transition-colors ${
            beforeEmphasis ? 'bg-white/[0.02]' : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="type-mono text-[11px] font-semibold tracking-[0.14em] text-ink-primary uppercase">
              Before · Unprocessed Signal
            </span>
            <span className="type-mono text-[10px] text-ink-secondary">
              {Math.round(effectiveSplit)}% visible
            </span>
          </div>
          <p className="text-xs text-ink-secondary leading-relaxed">
            Illustrates an unshaped spectral contour and wider transient crest variation prior to
            mastering stage adjustments.
          </p>
        </div>

        <div
          className={`px-5 py-4 transition-colors ${
            afterEmphasis ? 'bg-gold/[0.04]' : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="type-mono text-[11px] font-semibold tracking-[0.14em] text-gold uppercase">
              After · Illustrative Master
            </span>
            <span className="type-mono text-[10px] text-cyan-signal">
              {Math.round(100 - effectiveSplit)}% visible
            </span>
          </div>
          <p className="text-xs text-ink-secondary leading-relaxed">
            Illustrates an organized spectral contour, cohesive dynamic envelope, and framed ceiling
            geometry across the five-stage workflow.
          </p>
        </div>
      </div>

      {/* Bottom Honest Disclosure Rail */}
      <div className="px-4 sm:px-6 py-2.5 border-t border-[var(--border-hairline)] bg-[var(--color-surface-deep)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] type-mono text-ink-secondary">
        <span>Drag the gold divider or use Left / Right arrow keys to compare.</span>
        <span>
          Simulated visualization data only — no demonstration audio files are attached.
        </span>
      </div>
    </div>
  );
};
