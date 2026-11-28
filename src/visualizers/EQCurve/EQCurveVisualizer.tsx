import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { DESIGN_TOKENS } from '../../config/design-tokens';
import { createVisibilityRafLoop } from '../../utils/rafVisibilityLoop';
import {
  clamp,
  createInitialBandsByMode,
  DB_GRID_TICKS,
  EQ_LIMITS,
  EQBand,
  EQChannelMode,
  EQFilterType,
  evaluateBandResponseDb,
  evaluateTotalResponseDb,
  formatFrequency,
  formatGain,
  formatQ,
  FREQ_GRID_TICKS,
  freqToNorm,
  gainToNorm,
  MINOR_FREQ_LINES,
  normToFreq,
  normToGain,
} from './eqMath';
import { RotaryKnob } from './RotaryKnob';

export interface BandPreviewValues {
  freq: number;
  gain: number;
}

export interface EQCurveVisualizerProps {
  reducedMotion?: boolean;
  /** Optional entrance showcase tween override for Band 4 (cleared immediately on user interaction) */
  band4Preview?: BandPreviewValues | null;
  /** Fires the moment the user clicks, drags, or adjusts any control */
  onUserInteract?: () => void;
  className?: string;
}

const VIEW_W = 920;
const VIEW_H = 356;
const PAD_L = 56;
const PAD_R = 24;
const PAD_T = 22;
const PAD_B = 34;
const PLOT_W = VIEW_W - PAD_L - PAD_R;
const PLOT_H = VIEW_H - PAD_T - PAD_B;

const CURVE_SAMPLES = 220;
const CHANNEL_MODES: readonly EQChannelMode[] = ['Stereo', 'Mid', 'Side'];
const FILTER_TYPES: readonly EQFilterType[] = ['Bell', 'Low Shelf', 'High Shelf'];

function freqToX(freq: number): number {
  return PAD_L + freqToNorm(freq) * PLOT_W;
}

function gainToY(gain: number): number {
  return PAD_T + gainToNorm(gain) * PLOT_H;
}

function xToFreq(x: number): number {
  return normToFreq((x - PAD_L) / PLOT_W);
}

function yToGain(y: number): number {
  return normToGain((y - PAD_T) / PLOT_H);
}

/**
 * Interactive ARCHON Parametric EQ Demonstration (Illustrative Web Visualizer).
 * Built as an authentic visual extension of the supplied ARCHON VST3 screenshot:
 * - Logarithmic 20 Hz - 20 kHz frequency axis & +12 / -12 dB grid
 * - Real-time Canvas cyan spectral silhouette responding to Stereo / Mid / Side modes & EQ curve
 * - Luminous gold parametric composite response curve + selected band envelope
 * - 5 draggable gold control nodes + brushed-obsidian Frequency / Gain / Q rotary controls
 */
export const EQCurveVisualizer: React.FC<EQCurveVisualizerProps> = ({
  reducedMotion = false,
  band4Preview = null,
  onUserInteract,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const curveFillId = `archon-eq-curve-fill-${uid}`;
  const soloFillId = `archon-eq-solo-fill-${uid}`;
  const plotClipId = `archon-eq-plot-clip-${uid}`;

  const [mode, setMode] = useState<EQChannelMode>('Stereo');
  const [bandsByMode, setBandsByMode] = useState<Record<EQChannelMode, EQBand[]>>(() =>
    createInitialBandsByMode()
  );
  const [selectedBandId, setSelectedBandId] = useState<number>(4);
  const [draggingBandId, setDraggingBandId] = useState<number | null>(null);
  const [hasInteracted, setHasInteracted] = useState<boolean>(false);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const spectrumCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const staticRedrawRef = useRef<(() => void) | null>(null);

  // Merge Band 4 scroll-reveal showcase override while user hasn't interacted yet
  const activeBands = useMemo(() => {
    const modeBands = bandsByMode[mode];
    if (!band4Preview || hasInteracted || mode !== 'Stereo') {
      return modeBands;
    }
    return modeBands.map((b) =>
      b.id === 4 ? { ...b, freq: band4Preview.freq, gain: band4Preview.gain } : b
    );
  }, [bandsByMode, mode, band4Preview, hasInteracted]);

  const selectedBand = useMemo(
    () => activeBands.find((b) => b.id === selectedBandId) ?? activeBands[3],
    [activeBands, selectedBandId]
  );

  // Keep latest bands/mode in refs for smooth 60fps Canvas spectrum loop without restarts
  const bandsRef = useRef<readonly EQBand[]>(activeBands);
  const modeRef = useRef<EQChannelMode>(mode);
  useEffect(() => {
    bandsRef.current = activeBands;
    modeRef.current = mode;
  }, [activeBands, mode]);

  const notifyUserInteract = useCallback(() => {
    if (!hasInteracted) {
      setHasInteracted(true);
    }
    onUserInteract?.();
  }, [hasInteracted, onUserInteract]);

  const updateBand = useCallback(
    (bandId: number, patch: Partial<EQBand>) => {
      notifyUserInteract();
      setBandsByMode((prev) => ({
        ...prev,
        [mode]: prev[mode].map((b) => (b.id === bandId ? { ...b, ...patch } : b)),
      }));
    },
    [mode, notifyUserInteract]
  );

  const handleResetMode = useCallback(() => {
    notifyUserInteract();
    const defaults = createInitialBandsByMode();
    setBandsByMode((prev) => ({
      ...prev,
      [mode]: defaults[mode],
    }));
    setSelectedBandId(4);
  }, [mode, notifyUserInteract]);

  // Convert client pointer position to SVG coordinate space
  const pointerToSvgCoords = useCallback((clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const x = ((clientX - rect.left) / rect.width) * VIEW_W;
    const y = ((clientY - rect.top) / rect.height) * VIEW_H;
    return { x, y };
  }, []);

  const handleNodePointerDown = (bandId: number, e: React.PointerEvent<SVGGElement>) => {
    e.stopPropagation();
    e.preventDefault();
    notifyUserInteract();
    setSelectedBandId(bandId);
    setDraggingBandId(bandId);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleNodePointerMove = (bandId: number, e: React.PointerEvent<SVGGElement>) => {
    if (draggingBandId !== bandId || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const pt = pointerToSvgCoords(e.clientX, e.clientY);
    if (!pt) return;
    const nextFreq = clamp(xToFreq(pt.x), EQ_LIMITS.minFreq, EQ_LIMITS.maxFreq);
    const nextGain = clamp(
      Math.round(yToGain(pt.y) * 10) / 10,
      EQ_LIMITS.minGain,
      EQ_LIMITS.maxGain
    );
    updateBand(bandId, { freq: nextFreq, gain: nextGain });
  };

  const handleNodePointerUp = (e: React.PointerEvent<SVGGElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDraggingBandId(null);
  };

  const handleNodeKeyDown = (band: EQBand, e: React.KeyboardEvent<SVGGElement>) => {
    const freqFactor = e.shiftKey ? 1.015 : 1.08;
    const gainStep = e.shiftKey ? 0.2 : 0.5;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      updateBand(band.id, { freq: clamp(band.freq * freqFactor, EQ_LIMITS.minFreq, EQ_LIMITS.maxFreq) });
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      updateBand(band.id, { freq: clamp(band.freq / freqFactor, EQ_LIMITS.minFreq, EQ_LIMITS.maxFreq) });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      updateBand(band.id, {
        gain: clamp(Math.round((band.gain + gainStep) * 10) / 10, EQ_LIMITS.minGain, EQ_LIMITS.maxGain),
      });
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      updateBand(band.id, {
        gain: clamp(Math.round((band.gain - gainStep) * 10) / 10, EQ_LIMITS.minGain, EQ_LIMITS.maxGain),
      });
    }
  };

  // Precompute gold composite curve path & selected-band solo envelope path
  const { curvePath, curveAreaPath, selectedBandAreaPath } = useMemo(() => {
    const zeroY = gainToY(0);
    const pts: string[] = [];
    const bandPts: string[] = [];

    for (let i = 0; i <= CURVE_SAMPLES; i++) {
      const norm = i / CURVE_SAMPLES;
      const freq = normToFreq(norm);
      const x = PAD_L + norm * PLOT_W;

      const totalDb = evaluateTotalResponseDb(activeBands, freq);
      const y = clamp(gainToY(totalDb), PAD_T, PAD_T + PLOT_H);
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`);

      const soloDb = evaluateBandResponseDb(selectedBand, freq);
      const sy = clamp(gainToY(soloDb), PAD_T, PAD_T + PLOT_H);
      bandPts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${sy.toFixed(2)}`);
    }

    const line = pts.join(' ');
    const area = `${line} L ${(PAD_L + PLOT_W).toFixed(2)} ${zeroY.toFixed(2)} L ${PAD_L.toFixed(2)} ${zeroY.toFixed(2)} Z`;
    const soloArea = `${bandPts.join(' ')} L ${(PAD_L + PLOT_W).toFixed(2)} ${zeroY.toFixed(2)} L ${PAD_L.toFixed(2)} ${zeroY.toFixed(2)} Z`;

    return {
      curvePath: line,
      curveAreaPath: area,
      selectedBandAreaPath: soloArea,
    };
  }, [activeBands, selectedBand]);

  // High-resolution Canvas Cyan Spectrum Analyzer aligned strictly to the SVG plot bounds
  useEffect(() => {
    const canvas = spectrumCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { spectrumCyan } = DESIGN_TOKENS.colors;
    let width = 0;
    let height = 0;
    const binCount = 160;
    const smoothedBins = new Float32Array(binCount);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const computeSpectrumBin = (norm: number, t: number, chMode: EQChannelMode): number => {
      const freq = normToFreq(norm);

      // Base pink-like mastering studio mix spectral slope matching ARCHON screenshot silhouette
      let base: number;
      if (chMode === 'Stereo') {
        base =
          0.56 * Math.exp(-Math.pow((norm - 0.24) / 0.24, 2)) +
          0.34 * Math.exp(-Math.pow((norm - 0.56) / 0.28, 2)) +
          0.19 * Math.exp(-Math.pow((norm - 0.84) / 0.2, 2));
      } else if (chMode === 'Mid') {
        // Focused low-end punch & vocal center body
        base =
          0.66 * Math.exp(-Math.pow((norm - 0.21) / 0.19, 2)) +
          0.42 * Math.exp(-Math.pow((norm - 0.52) / 0.22, 2)) +
          0.11 * Math.exp(-Math.pow((norm - 0.82) / 0.18, 2));
      } else {
        // Side channel: clean sub rolloff + stereo width air in upper-mids & highs
        const highpass = clamp((norm - 0.14) * 2.4, 0, 1);
        base =
          highpass *
          (0.28 * Math.exp(-Math.pow((norm - 0.44) / 0.2, 2)) +
            0.44 * Math.exp(-Math.pow((norm - 0.72) / 0.22, 2)) +
            0.25 * Math.exp(-Math.pow((norm - 0.91) / 0.15, 2)));
      }

      // Organic FFT harmonic micro-peaks (replicates fine studio analyzer teeth)
      const fine =
        0.065 * Math.sin(norm * 68 + t * 2.3) +
        0.045 * Math.sin(norm * 134 - t * 3.1 + 1.4) +
        0.032 * Math.cos(norm * 240 + t * 4.4);

      const pulse =
        0.055 * Math.sin(t * 1.9 + norm * 6.5) * Math.exp(-Math.pow((norm - 0.25) / 0.28, 2));

      // Couple spectrum gently to current EQ response curve
      const eqDb = evaluateTotalResponseDb(bandsRef.current, freq);
      const eqContribution = eqDb * 0.022;

      return clamp(base + fine + pulse + eqContribution, 0.03, 0.92);
    };

    const drawSpectrum = (t: number, instant: boolean) => {
      ctx.clearRect(0, 0, width, height);

      const chMode = modeRef.current;

      // Update smoothed FFT bins
      for (let i = 0; i < binCount; i++) {
        const norm = i / (binCount - 1);
        const target = computeSpectrumBin(norm, t, chMode);
        smoothedBins[i] = instant ? target : smoothedBins[i] + (target - smoothedBins[i]) * 0.18;
      }

      // Soft vertical cyan spectrum gradient matching ARCHON screenshot
      const fillGrad = ctx.createLinearGradient(0, 0, 0, height);
      fillGrad.addColorStop(0, 'rgba(0, 200, 216, 0.42)');
      fillGrad.addColorStop(0.55, 'rgba(0, 200, 216, 0.19)');
      fillGrad.addColorStop(1, 'rgba(0, 200, 216, 0.02)');

      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let i = 0; i < binCount; i++) {
        const x = (i / (binCount - 1)) * width;
        const y = height * (1 - smoothedBins[i]);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fillStyle = fillGrad;
      ctx.fill();

      // Subtle crisp cyan upper spectral ridge
      ctx.beginPath();
      for (let i = 0; i < binCount; i++) {
        const x = (i / (binCount - 1)) * width;
        const y = height * (1 - smoothedBins[i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = spectrumCyan;
      ctx.globalAlpha = 0.62;
      ctx.lineWidth = 1.15;
      ctx.stroke();
      ctx.globalAlpha = 1;
    };

    resize();

    if (reducedMotion) {
      const redrawStatic = () => drawSpectrum(1.2, true);
      staticRedrawRef.current = redrawStatic;
      redrawStatic();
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

    const start = performance.now();
    const stopLoop = createVisibilityRafLoop({
      element: canvas,
      rootMargin: '120px 0px',
      onFrame: (now) => {
        drawSpectrum((now - start) * 0.001, false);
      },
    });

    return () => {
      staticRedrawRef.current = null;
      stopLoop();
      window.removeEventListener('resize', onResize);
    };
  }, [reducedMotion]);

  // Redraw single static spectrum frame under reducedMotion when bands/mode change
  useEffect(() => {
    if (!reducedMotion) return;
    staticRedrawRef.current?.();
  }, [reducedMotion, activeBands, mode]);

  // Selected band pixel position for crosshair & floating tag
  const selX = freqToX(selectedBand.freq);
  const selY = gainToY(selectedBand.gain);
  const badgeFlipLeft = selX > VIEW_W - 185;
  const badgeFlipBelow = selY < PAD_T + 50;

  // Normalized values for Frequency, Gain, Q rotary knobs
  const freqNorm = freqToNorm(selectedBand.freq);
  const gainNorm = (selectedBand.gain - EQ_LIMITS.minGain) / (EQ_LIMITS.maxGain - EQ_LIMITS.minGain);
  const qNorm =
    (Math.log(selectedBand.q / EQ_LIMITS.minQ)) /
    (Math.log(EQ_LIMITS.maxQ / EQ_LIMITS.minQ));

  const cycleBand = (delta: -1 | 1) => {
    notifyUserInteract();
    setSelectedBandId((prev) => {
      const next = prev + delta;
      if (next < 1) return 5;
      if (next > 5) return 1;
      return next;
    });
  };

  return (
    <div
      className={`eq-console-shell rounded-[var(--radius-lg)] archon-surface-elevated border border-[var(--border-metallic)] overflow-hidden shadow-[var(--shadow-deep)] ${className}`.trim()}
    >
      {/* Top Plugin Module Header matching ARCHON interface */}
      <div className="px-4 sm:px-6 py-4 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-4 bg-obsidian/70">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="w-[2px] h-5 bg-gold rounded-full" />
          <div className="flex items-baseline gap-3">
            <span className="font-display text-sm sm:text-base font-medium text-ink-primary tracking-[0.02em]">
              Parametric EQ
            </span>
            <span className="type-mono text-[10px] tracking-[0.16em] text-gold hidden sm:inline">
              01 · ACTIVE
            </span>
          </div>
        </div>

        {/* Stereo / Mid / Side Mode Switcher + Reset */}
        <div className="flex items-center gap-2.5">
          <div
            role="tablist"
            aria-label="EQ channel visualization mode"
            className="inline-flex items-center p-0.5 rounded-[var(--radius-sm)] bg-obsidian border border-[var(--border-subtle)]"
          >
            {CHANNEL_MODES.map((m) => {
              const active = mode === m;
              return (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    notifyUserInteract();
                    setMode(m);
                  }}
                  className={`px-3.5 py-1.5 rounded-[3px] text-xs font-medium transition-all cursor-pointer ${
                    active
                      ? 'bg-gold/14 text-gold border border-[var(--border-metallic-gold)] shadow-[var(--glow-gold-subtle)]'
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
            onClick={handleResetMode}
            title={`Reset ${mode} EQ bands`}
            aria-label={`Reset ${mode} EQ bands to default`}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-obsidian text-[11px] type-mono text-ink-secondary hover:text-gold hover:border-[var(--border-metallic-gold)] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>

      {/* Main Logarithmic Graph Plot Container */}
      <div className="relative bg-[var(--color-surface-deep)] px-2 sm:px-4 pt-3 pb-2">
        <div className="relative w-full" style={{ aspectRatio: `${VIEW_W} / ${VIEW_H}` }}>
          {/* Layer 1: Synchronized Canvas Cyan Spectrum Analyzer aligned exactly to SVG plot bounds */}
          <div
            className="eq-spectrum-layer absolute overflow-hidden pointer-events-none"
            style={{
              left: `${(PAD_L / VIEW_W) * 100}%`,
              top: `${(PAD_T / VIEW_H) * 100}%`,
              width: `${(PLOT_W / VIEW_W) * 100}%`,
              height: `${(PLOT_H / VIEW_H) * 100}%`,
            }}
          >
            <canvas ref={spectrumCanvasRef} className="w-full h-full block" />
          </div>

          {/* Layer 2: Precision Interactive SVG Grid, Gold Curve & 5 Draggable Control Nodes */}
          <svg
            ref={svgRef}
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            role="application"
            aria-label={`ARCHON Parametric EQ interactive graph in ${mode} mode, 20 Hz to 20 kHz, +12 to -12 dB`}
            className="relative z-10 w-full h-full block select-none touch-pan-y"
          >
            <defs>
              <linearGradient id={curveFillId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FACD68" stopOpacity="0.14" />
                <stop offset="50%" stopColor="#FACD68" stopOpacity="0.03" />
                <stop offset="100%" stopColor="#FACD68" stopOpacity="0.14" />
              </linearGradient>

              <linearGradient id={soloFillId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FACD68" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#D9A441" stopOpacity="0.06" />
              </linearGradient>

              <clipPath id={plotClipId}>
                <rect x={PAD_L} y={PAD_T} width={PLOT_W} height={PLOT_H} />
              </clipPath>
            </defs>

            {/* Plot Frame Border */}
            <rect
              x={PAD_L}
              y={PAD_T}
              width={PLOT_W}
              height={PLOT_H}
              fill="none"
              stroke="rgba(242,240,233,0.09)"
              strokeWidth="1"
            />

            {/* Minor Logarithmic Frequency Grid Lines */}
            {MINOR_FREQ_LINES.map((hz) => {
              const x = freqToX(hz);
              return (
                <line
                  key={hz}
                  x1={x}
                  y1={PAD_T}
                  x2={x}
                  y2={PAD_T + PLOT_H}
                  stroke="rgba(242,240,233,0.035)"
                  strokeWidth="1"
                />
              );
            })}

            {/* Major Logarithmic Frequency Grid Lines & Axis Labels */}
            {FREQ_GRID_TICKS.map((tick) => {
              const x = freqToX(tick.hz);
              return (
                <g key={tick.hz}>
                  <line
                    x1={x}
                    y1={PAD_T}
                    x2={x}
                    y2={PAD_T + PLOT_H}
                    stroke="rgba(242,240,233,0.085)"
                    strokeWidth="1"
                  />
                  <text
                    x={tick.hz === 20000 ? x - 4 : x}
                    y={VIEW_H - 11}
                    textAnchor={tick.hz === 20 ? 'start' : tick.hz === 20000 ? 'end' : 'middle'}
                    fontSize="10.5"
                    fill="#929292"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {tick.label}
                  </text>
                </g>
              );
            })}

            {/* Horizontal Decibel Grid Lines & Labels (+12, +6, 0, -6, -12 dB) */}
            {DB_GRID_TICKS.map((db) => {
              const y = gainToY(db);
              const isZero = db === 0;
              return (
                <g key={db}>
                  <line
                    x1={PAD_L}
                    y1={y}
                    x2={PAD_L + PLOT_W}
                    y2={y}
                    stroke={isZero ? 'rgba(242,240,233,0.22)' : 'rgba(242,240,233,0.075)'}
                    strokeWidth={isZero ? '1.15' : '1'}
                    strokeDasharray={isZero ? undefined : '2 3'}
                  />
                  <text
                    x={PAD_L - 10}
                    y={y + 3.5}
                    textAnchor="end"
                    fontSize="10.5"
                    fill={isZero ? '#F2F0E9' : '#929292'}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {db > 0 ? `+${db} dB` : `${db} dB`}
                  </text>
                </g>
              );
            })}

            {/* Selected Band Envelope + Composite Gold Frequency Response Curve */}
            <g clipPath={`url(#${plotClipId})`} className="eq-curve-group">
              {/* Individual selected band subtle highlight envelope */}
              <path d={selectedBandAreaPath} fill={`url(#${soloFillId})`} />

              {/* Composite curve fill toward 0 dB */}
              <path d={curveAreaPath} fill={`url(#${curveFillId})`} />

              {/* Soft outer luminous gold stroke (lightweight dual-stroke glow without feGaussianBlur) */}
              <path
                d={curvePath}
                fill="none"
                stroke="#FACD68"
                strokeWidth="6.5"
                strokeOpacity="0.16"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Razor-sharp primary gold response curve */}
              <path
                className="eq-curve-path"
                d={curvePath}
                fill="none"
                stroke="#FACD68"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            {/* Selected Node Precision Vertical Crosshair */}
            <g className="pointer-events-none">
              <line
                x1={selX}
                y1={PAD_T}
                x2={selX}
                y2={PAD_T + PLOT_H}
                stroke="rgba(250,205,104,0.28)"
                strokeWidth="1"
                strokeDasharray="3 4"
              />
            </g>

            {/* Five Interactive Draggable Control Nodes */}
            {activeBands.map((band) => {
              const cx = freqToX(band.freq);
              const cy = gainToY(band.gain);
              const isSelected = band.id === selectedBand.id;
              const isDragging = band.id === draggingBandId;

              return (
                <g
                  key={band.id}
                  tabIndex={0}
                  role="slider"
                  aria-label={`${band.label}, ${band.type}, ${formatFrequency(band.freq)}, ${formatGain(band.gain)}, Q ${formatQ(band.q)}`}
                  aria-valuemin={EQ_LIMITS.minGain}
                  aria-valuemax={EQ_LIMITS.maxGain}
                  aria-valuenow={Number(band.gain.toFixed(1))}
                  onPointerDown={(e) => handleNodePointerDown(band.id, e)}
                  onPointerMove={(e) => handleNodePointerMove(band.id, e)}
                  onPointerUp={handleNodePointerUp}
                  onPointerCancel={handleNodePointerUp}
                  onKeyDown={(e) => handleNodeKeyDown(band, e)}
                  onFocus={() => setSelectedBandId(band.id)}
                  className="eq-node-group touch-none cursor-grab active:cursor-grabbing focus:outline-none"
                >
                  {/* Generous invisible hit area for effortless touch/mouse dragging */}
                  <circle cx={cx} cy={cy} r="24" fill="transparent" />

                  {/* Selected Node Gold Illumination Halo */}
                  {isSelected && (
                    <>
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isDragging ? 20 : 16}
                        fill="rgba(250,205,104,0.14)"
                      />
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isDragging ? 13 : 10.5}
                        fill="none"
                        stroke="rgba(250,205,104,0.52)"
                        strokeWidth="1"
                      />
                    </>
                  )}

                  {/* Outer Metallic Node Ring */}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isSelected ? 6.8 : 5.2}
                    fill="#090909"
                    stroke={isSelected ? '#FACD68' : '#D9A441'}
                    strokeWidth={isSelected ? 2.4 : 1.75}
                  />

                  {/* Subtle Band Index inside / beside node */}
                  <text
                    x={cx}
                    y={cy + 3}
                    textAnchor="middle"
                    fontSize={isSelected ? '7.5' : '6.8'}
                    fontWeight="600"
                    fill={isSelected ? '#FACD68' : '#F2F0E9'}
                    fontFamily="JetBrains Mono, monospace"
                    className="pointer-events-none"
                  >
                    {band.id}
                  </text>
                </g>
              );
            })}

            {/* Floating Live Parameter Readout beside Selected Node */}
            <g
              className="pointer-events-none"
              transform={`translate(${
                badgeFlipLeft ? selX - 154 : selX + 14
              }, ${badgeFlipBelow ? selY + 14 : selY - 38})`}
            >
              <rect
                x="0"
                y="0"
                width="140"
                height="28"
                rx="4"
                fill="rgba(9,9,9,0.9)"
                stroke="rgba(250,205,104,0.45)"
                strokeWidth="1"
              />
              <text
                x="10"
                y="17.5"
                fontSize="10.5"
                fill="#FACD68"
                fontFamily="JetBrains Mono, monospace"
              >
                {formatFrequency(selectedBand.freq)} · {formatGain(selectedBand.gain)}
              </text>
            </g>
          </svg>
        </div>
      </div>

      {/* Hardware-Inspired Bottom Control Deck matching ARCHON Screenshot */}
      <div className="eq-control-deck px-4 sm:px-6 py-5 border-t border-[var(--border-hairline)] bg-obsidian/80">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          {/* Left: Band Selector (< Band 4 >) & Filter Type */}
          <div className="flex flex-wrap items-center gap-4 sm:gap-5">
            <div className="flex flex-col gap-2">
              <div className="inline-flex items-center justify-between gap-3 px-2.5 py-1.5 rounded-[var(--radius-sm)] bg-elevated border border-[var(--border-subtle)] min-w-[138px]">
                <button
                  type="button"
                  onClick={() => cycleBand(-1)}
                  aria-label="Previous EQ band"
                  className="p-0.5 text-ink-secondary hover:text-gold transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="font-display text-xs font-medium text-ink-primary tracking-[0.04em]">
                  Band {selectedBand.id}
                </span>
                <button
                  type="button"
                  onClick={() => cycleBand(1)}
                  aria-label="Next EQ band"
                  className="p-0.5 text-ink-secondary hover:text-gold transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Filter Type Selector (Bell / Low Shelf / High Shelf) */}
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-ink-secondary">Type</span>
                <div className="inline-flex items-center p-0.5 rounded-[var(--radius-sm)] bg-elevated border border-[var(--border-subtle)]">
                  {FILTER_TYPES.map((ft) => {
                    const active = selectedBand.type === ft;
                    return (
                      <button
                        key={ft}
                        type="button"
                        onClick={() => updateBand(selectedBand.id, { type: ft })}
                        className={`px-2 py-1 rounded-[2px] text-[10px] type-mono transition-colors cursor-pointer ${
                          active
                            ? 'bg-gold/15 text-gold border border-[var(--border-metallic-gold)]'
                            : 'text-ink-secondary hover:text-ink-primary border border-transparent'
                        }`}
                      >
                        {ft === 'Low Shelf' ? 'L-Shelf' : ft === 'High Shelf' ? 'H-Shelf' : 'Bell'}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Center: Three Calibrated ARCHON Rotary Knobs (Frequency, Gain, Q) */}
          <div className="flex flex-wrap items-center gap-5 sm:gap-7">
            <RotaryKnob
              label="Frequency"
              normalizedValue={freqNorm}
              displayValue={formatFrequency(selectedBand.freq)}
              defaultNormalized={freqToNorm(
                createInitialBandsByMode()[mode][selectedBand.id - 1].freq
              )}
              onInteractStart={notifyUserInteract}
              onChangeNormalized={(n) =>
                updateBand(selectedBand.id, { freq: normToFreq(n) })
              }
            />

            <RotaryKnob
              label="Gain"
              normalizedValue={gainNorm}
              displayValue={formatGain(selectedBand.gain)}
              bipolar
              defaultNormalized={0.5}
              onInteractStart={notifyUserInteract}
              onChangeNormalized={(n) => {
                const db =
                  EQ_LIMITS.minGain + n * (EQ_LIMITS.maxGain - EQ_LIMITS.minGain);
                updateBand(selectedBand.id, { gain: Math.round(db * 10) / 10 });
              }}
            />

            <RotaryKnob
              label="Q"
              normalizedValue={qNorm}
              displayValue={formatQ(selectedBand.q)}
              defaultNormalized={
                Math.log(1.2 / EQ_LIMITS.minQ) /
                Math.log(EQ_LIMITS.maxQ / EQ_LIMITS.minQ)
              }
              onInteractStart={notifyUserInteract}
              onChangeNormalized={(n) => {
                const nextQ =
                  EQ_LIMITS.minQ * Math.pow(EQ_LIMITS.maxQ / EQ_LIMITS.minQ, n);
                updateBand(selectedBand.id, { q: Math.round(nextQ * 100) / 100 });
              }}
            />
          </div>
        </div>
      </div>

      {/* Bottom Status Rail & Honest Illustrative Disclosure */}
      <div className="px-4 sm:px-6 py-2.5 border-t border-[var(--border-hairline)] bg-[var(--color-surface-deep)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] type-mono">
        <div className="flex items-center gap-2 text-ink-secondary">
          <span>Demo Signal:</span>
          <span className="text-gold">Studio Mastering Mix</span>
          <span aria-hidden="true" className="text-ink-primary/20">·</span>
          <span className="text-cyan-signal">{mode}</span>
        </div>

        <span className="eq-interactive-badge text-ink-secondary">
          Interactive web visualization — illustrative demonstration only (does not process VST3 audio)
        </span>
      </div>
    </div>
  );
};
