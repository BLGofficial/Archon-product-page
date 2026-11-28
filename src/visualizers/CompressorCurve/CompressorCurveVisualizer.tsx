import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { createVisibilityRafLoop } from '../../utils/rafVisibilityLoop';
import {
  attackToNorm,
  clamp,
  DB_AXIS_TICKS,
  DEFAULT_DYNAMICS_PARAMS,
  DYNAMICS_LIMITS,
  DynamicsParams,
  evaluateCompressorOutputDb,
  evaluateGainReductionDb,
  formatDb,
  formatMs,
  formatRatio,
  makeupToNorm,
  normToAttack,
  normToMakeup,
  normToRatio,
  normToRelease,
  normToThreshold,
  ratioToNorm,
  releaseToNorm,
  thresholdToNorm,
} from './dynamicsMath';
import { RotaryKnob } from '../EQCurve/RotaryKnob';

export interface CompressorCurveVisualizerProps {
  reducedMotion?: boolean;
  /** Optional entrance showcase tween override for Threshold (cleared immediately on interaction) */
  thresholdPreview?: number | null;
  /** Fires the moment the user clicks, drags, or adjusts any control */
  onUserInteract?: () => void;
  className?: string;
}

const VIEW_W = 540;
const VIEW_H = 380;
const PAD_L = 54;
const PAD_R = 26;
const PAD_T = 22;
const PAD_B = 40;
const PLOT_W = VIEW_W - PAD_L - PAD_R;
const PLOT_H = VIEW_H - PAD_T - PAD_B;
const CURVE_STEPS = 120;

interface LiveMeterState {
  inputL: number;
  inputR: number;
  outputL: number;
  outputR: number;
  grL: number;
  grR: number;
  peakInput: number;
  peakOutput: number;
  peakGr: number;
}

function dbToX(db: number): number {
  const norm =
    (clamp(db, DYNAMICS_LIMITS.minDb, DYNAMICS_LIMITS.maxDb) - DYNAMICS_LIMITS.minDb) /
    (DYNAMICS_LIMITS.maxDb - DYNAMICS_LIMITS.minDb);
  return PAD_L + norm * PLOT_W;
}

function dbToY(db: number): number {
  const norm =
    (DYNAMICS_LIMITS.maxDb - clamp(db, DYNAMICS_LIMITS.minDb, DYNAMICS_LIMITS.maxDb)) /
    (DYNAMICS_LIMITS.maxDb - DYNAMICS_LIMITS.minDb);
  return PAD_T + norm * PLOT_H;
}

function xToDb(x: number): number {
  const norm = clamp((x - PAD_L) / PLOT_W, 0, 1);
  return DYNAMICS_LIMITS.minDb + norm * (DYNAMICS_LIMITS.maxDb - DYNAMICS_LIMITS.minDb);
}

function levelDbToMeterPct(db: number): number {
  return clamp(
    ((db - DYNAMICS_LIMITS.minDb) / (DYNAMICS_LIMITS.maxDb - DYNAMICS_LIMITS.minDb)) * 100,
    0,
    100
  );
}

function grDbToMeterPct(grDb: number): number {
  return clamp((grDb / 24) * 100, 0, 100);
}

/**
 * Interactive ARCHON Dynamics / Compressor Visualization (Illustrative Web Demo).
 * Faithfully reflects the ARCHON Dynamics architecture:
 * - Gold transfer curve, 1:1 unity reference, and draggable threshold knee
 * - Cyan signal level operating point, Input/Output dBFS meters, and top-down GR meters
 * - Five synchronized hardware rotary controls: Threshold, Ratio, Attack, Release, Makeup
 */
export const CompressorCurveVisualizer: React.FC<CompressorCurveVisualizerProps> = ({
  reducedMotion = false,
  thresholdPreview = null,
  onUserInteract,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const cyanFillId = `archon-dyn-cyan-fill-${uid}`;
  const grDeltaId = `archon-dyn-gr-delta-${uid}`;
  const goldGlowId = `archon-dyn-gold-glow-${uid}`;
  const plotClipId = `archon-dyn-plot-clip-${uid}`;

  const [params, setParams] = useState<DynamicsParams>(DEFAULT_DYNAMICS_PARAMS);
  const [hasInteracted, setHasInteracted] = useState<boolean>(false);
  const [draggingThreshold, setDraggingThreshold] = useState<boolean>(false);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);

  // Merge entrance showcase threshold override until user interacts
  const activeParams = useMemo<DynamicsParams>(() => {
    if (thresholdPreview === null || hasInteracted) {
      return params;
    }
    return { ...params, threshold: thresholdPreview };
  }, [params, thresholdPreview, hasInteracted]);

  const paramsRef = useRef<DynamicsParams>(activeParams);
  useEffect(() => {
    paramsRef.current = activeParams;
  }, [activeParams]);

  // Calibrated static baseline for reduced-motion or initial render
  const computeStaticMeters = useCallback((p: DynamicsParams): LiveMeterState => {
    const inL = -11.2;
    const inR = -12.0;
    const grL = evaluateGainReductionDb(inL, p.threshold, p.ratio);
    const grR = evaluateGainReductionDb(inR, p.threshold, p.ratio);
    const outL = clamp(inL - grL + p.makeup, DYNAMICS_LIMITS.minDb, 0);
    const outR = clamp(inR - grR + p.makeup, DYNAMICS_LIMITS.minDb, 0);
    return {
      inputL: inL,
      inputR: inR,
      outputL: outL,
      outputR: outR,
      grL,
      grR,
      peakInput: inL,
      peakOutput: outL,
      peakGr: grL,
    };
  }, []);

  const [meters, setMeters] = useState<LiveMeterState>(() =>
    computeStaticMeters(DEFAULT_DYNAMICS_PARAMS)
  );

  // Update static meter preview immediately when reducedMotion is enabled
  useEffect(() => {
    if (reducedMotion) {
      setMeters(computeStaticMeters(activeParams));
    }
  }, [reducedMotion, activeParams, computeStaticMeters]);

  // Live illustrative mastering envelope ballistics driven by Attack & Release
  useEffect(() => {
    if (reducedMotion) return;
    const shellEl = shellRef.current;
    if (!shellEl) return;

    let lastTime = performance.now();
    let uiThrottle = 0;

    let envGrL = 0;
    let envGrR = 0;
    let peakIn = -30;
    let peakOut = -30;
    let peakGr = 0;

    const startTime = performance.now();

    const stopLoop = createVisibilityRafLoop({
      element: shellEl,
      rootMargin: '120px 0px',
      onVisibilityChange: (active) => {
        if (active) lastTime = performance.now();
      },
      onFrame: (now) => {
        const dtSec = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
        lastTime = now;
        const t = (now - startTime) * 0.001;
        const p = paramsRef.current;

        // Synthetic mastering mix envelope with musical transient peaks (~118 BPM pulse + body)
        const beatPhase = (t * 1.96) % 1;
        const kickTransient = Math.exp(-beatPhase * 9.5) * 14.5;
        const snarePhase = ((t * 1.96 + 0.5) % 1);
        const snareTransient = Math.exp(-snarePhase * 12) * 10.5;
        const musicalSwell =
          Math.sin(t * 0.85) * 4.2 +
          Math.sin(t * 2.15 + 1.1) * 2.4 +
          Math.cos(t * 3.7) * 1.3;

        const inputL = clamp(-22.5 + kickTransient + snareTransient * 0.85 + musicalSwell, -56, -2.5);
        const inputR = clamp(
          -23.0 +
            kickTransient * 0.96 +
            snareTransient * 0.95 +
            musicalSwell * 0.92 +
            Math.sin(t * 1.6) * 1.1,
          -56,
          -2.5
        );

        const targetGrL = evaluateGainReductionDb(inputL, p.threshold, p.ratio);
        const targetGrR = evaluateGainReductionDb(inputR, p.threshold, p.ratio);

        // Exponential attack/release envelope coefficients scaled for clear visual legibility
        const attackTau = Math.max(0.012, (p.attack / 1000) * 3.2);
        const releaseTau = Math.max(0.05, (p.release / 1000) * 1.35);

        const coeffL =
          targetGrL > envGrL
            ? 1 - Math.exp(-dtSec / attackTau)
            : 1 - Math.exp(-dtSec / releaseTau);
        const coeffR =
          targetGrR > envGrR
            ? 1 - Math.exp(-dtSec / attackTau)
            : 1 - Math.exp(-dtSec / releaseTau);

        envGrL += (targetGrL - envGrL) * coeffL;
        envGrR += (targetGrR - envGrR) * coeffR;

        const outputL = clamp(inputL - envGrL + p.makeup, DYNAMICS_LIMITS.minDb, 0);
        const outputR = clamp(inputR - envGrR + p.makeup, DYNAMICS_LIMITS.minDb, 0);

        const maxIn = Math.max(inputL, inputR);
        const maxOut = Math.max(outputL, outputR);
        const maxGr = Math.max(envGrL, envGrR);

        peakIn = maxIn > peakIn ? maxIn : peakIn - dtSec * 6.5;
        peakOut = maxOut > peakOut ? maxOut : peakOut - dtSec * 6.5;
        peakGr = maxGr > peakGr ? maxGr : Math.max(0, peakGr - dtSec * 4.5);

        uiThrottle += dtSec;
        if (uiThrottle >= 0.04) {
          uiThrottle = 0;
          setMeters({
            inputL,
            inputR,
            outputL,
            outputR,
            grL: envGrL,
            grR: envGrR,
            peakInput: clamp(peakIn, -60, 0),
            peakOutput: clamp(peakOut, -60, 0),
            peakGr: clamp(peakGr, 0, 24),
          });
        }
      },
    });

    return () => {
      stopLoop();
    };
  }, [reducedMotion]);

  const notifyUserInteract = useCallback(() => {
    if (!hasInteracted) {
      setHasInteracted(true);
    }
    onUserInteract?.();
  }, [hasInteracted, onUserInteract]);

  const updateParam = useCallback(
    <K extends keyof DynamicsParams>(key: K, value: DynamicsParams[K]) => {
      notifyUserInteract();
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [notifyUserInteract]
  );

  const handleReset = useCallback(() => {
    notifyUserInteract();
    setParams(DEFAULT_DYNAMICS_PARAMS);
  }, [notifyUserInteract]);

  // Direct pointer drag on the threshold knee node along the transfer curve
  const handleThresholdPointerDown = (e: React.PointerEvent<SVGGElement>) => {
    e.preventDefault();
    e.stopPropagation();
    notifyUserInteract();
    setDraggingThreshold(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleThresholdPointerMove = (e: React.PointerEvent<SVGGElement>) => {
    if (!draggingThreshold || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0) return;
    const svgX = ((e.clientX - rect.left) / rect.width) * VIEW_W;
    const nextThreshold = clamp(
      Math.round(xToDb(svgX) * 10) / 10,
      DYNAMICS_LIMITS.minThreshold,
      DYNAMICS_LIMITS.maxThreshold
    );
    updateParam('threshold', nextThreshold);
  };

  const handleThresholdPointerUp = (e: React.PointerEvent<SVGGElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDraggingThreshold(false);
  };

  const handleThresholdKeyDown = (e: React.KeyboardEvent<SVGGElement>) => {
    const step = e.shiftKey ? 0.5 : 2.0;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      updateParam(
        'threshold',
        clamp(activeParams.threshold + step, DYNAMICS_LIMITS.minThreshold, DYNAMICS_LIMITS.maxThreshold)
      );
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      updateParam(
        'threshold',
        clamp(activeParams.threshold - step, DYNAMICS_LIMITS.minThreshold, DYNAMICS_LIMITS.maxThreshold)
      );
    }
  };

  // Precompute transfer curve SVG paths (with makeup & pre-makeup GR delta region)
  const { transferCurvePath, preMakeupPath, grZonePath, curveUnderFillPath } = useMemo(() => {
    const curvePts: string[] = [];
    const preMakeupPts: string[] = [];
    const grUpperPts: string[] = [];
    const grLowerPts: string[] = [];

    for (let i = 0; i <= CURVE_STEPS; i++) {
      const norm = i / CURVE_STEPS;
      const inDb = DYNAMICS_LIMITS.minDb + norm * (DYNAMICS_LIMITS.maxDb - DYNAMICS_LIMITS.minDb);
      const x = dbToX(inDb);

      const gr = evaluateGainReductionDb(inDb, activeParams.threshold, activeParams.ratio);
      const preMakeupOut = clamp(inDb - gr, DYNAMICS_LIMITS.minDb, DYNAMICS_LIMITS.maxDb);
      const finalOut = clamp(
        evaluateCompressorOutputDb(inDb, activeParams),
        DYNAMICS_LIMITS.minDb,
        DYNAMICS_LIMITS.maxDb
      );

      const yFinal = dbToY(finalOut);
      const yPre = dbToY(preMakeupOut);
      const yUnity = dbToY(inDb);

      curvePts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${yFinal.toFixed(2)}`);
      preMakeupPts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${yPre.toFixed(2)}`);

      if (gr > 0.02) {
        grUpperPts.push(`${x.toFixed(2)} ${yUnity.toFixed(2)}`);
        grLowerPts.unshift(`${x.toFixed(2)} ${yPre.toFixed(2)}`);
      }
    }

    const curveStr = curvePts.join(' ');
    const underFill = `${curveStr} L ${(PAD_L + PLOT_W).toFixed(2)} ${(PAD_T + PLOT_H).toFixed(2)} L ${PAD_L.toFixed(2)} ${(PAD_T + PLOT_H).toFixed(2)} Z`;

    const grArea =
      grUpperPts.length > 1
        ? `M ${grUpperPts.join(' L ')} L ${grLowerPts.join(' L ')} Z`
        : '';

    return {
      transferCurvePath: curveStr,
      preMakeupPath: preMakeupPts.join(' '),
      grZonePath: grArea,
      curveUnderFillPath: underFill,
    };
  }, [activeParams]);

  // Threshold knee coordinates on the active transfer curve
  const thX = dbToX(activeParams.threshold);
  const thOutDb = clamp(
    evaluateCompressorOutputDb(activeParams.threshold, activeParams),
    DYNAMICS_LIMITS.minDb,
    DYNAMICS_LIMITS.maxDb
  );
  const thY = dbToY(thOutDb);

  // Live cyan signal operating point on the graph
  const liveInDb = Math.max(meters.inputL, meters.inputR);
  const liveGrDb = Math.max(meters.grL, meters.grR);
  const liveOutDb = clamp(liveInDb - liveGrDb + activeParams.makeup, DYNAMICS_LIMITS.minDb, 0);
  const sigX = dbToX(liveInDb);
  const sigY = dbToY(liveOutDb);
  const sigUnityY = dbToY(liveInDb);

  const badgeFlipLeft = thX > VIEW_W - 180;
  const badgeFlipBelow = thY < PAD_T + 46;

  return (
    <div
      ref={shellRef}
      className={`dyn-console-shell rounded-[var(--radius-lg)] archon-surface-elevated border border-[var(--border-metallic)] overflow-hidden shadow-[var(--shadow-deep)] ${className}`.trim()}
    >
      {/* Top Plugin Module Header matching ARCHON Dynamics Interface */}
      <div className="px-4 sm:px-6 py-4 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-4 bg-obsidian/70">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="w-[2px] h-5 bg-gold rounded-full" />
          <div className="flex items-baseline gap-3">
            <span className="font-display text-sm sm:text-base font-medium text-ink-primary tracking-[0.04em] uppercase">
              Dynamics
            </span>
            <span className="type-mono text-[10px] tracking-[0.16em] text-gold hidden sm:inline">
              02 · COMPRESSOR
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="hidden sm:inline-flex items-center gap-2 px-3 py-1 rounded-[var(--radius-sm)] bg-obsidian border border-[var(--border-metallic-gold)] text-[11px] type-mono">
            <span className="text-ink-secondary">Threshold</span>
            <span className="text-gold">{formatDb(activeParams.threshold)}</span>
            <span aria-hidden="true" className="text-ink-primary/20">·</span>
            <span className="text-ink-primary">{formatRatio(activeParams.ratio)}</span>
          </div>

          <button
            type="button"
            onClick={handleReset}
            title="Reset Dynamics controls to default"
            aria-label="Reset Dynamics parameters to default"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-obsidian text-[11px] type-mono text-ink-secondary hover:text-gold hover:border-[var(--border-metallic-gold)] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>

      {/* Main Split Display: Left Transfer Graph + Right Input/GR/Output Metering Bank */}
      <div className="grid grid-cols-1 lg:grid-cols-12 bg-[var(--color-surface-deep)]">
        {/* Left: Transfer Curve & Signal Visualization Graph */}
        <div className="lg:col-span-8 p-3 sm:p-5 border-b lg:border-b-0 lg:border-r border-[var(--border-hairline)]">
          <div className="relative w-full" style={{ aspectRatio: `${VIEW_W} / ${VIEW_H}` }}>
            <svg
              ref={svgRef}
              viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
              role="application"
              aria-label={`ARCHON Dynamics compressor transfer curve, Threshold ${formatDb(activeParams.threshold)}, Ratio ${formatRatio(activeParams.ratio)}, Makeup ${formatDb(activeParams.makeup, true)}`}
              className="w-full h-full block select-none touch-pan-y"
            >
              <defs>
                <linearGradient id={cyanFillId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00C8D8" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="#00C8D8" stopOpacity="0.01" />
                </linearGradient>

                <linearGradient id={grDeltaId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00C8D8" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#00C8D8" stopOpacity="0.08" />
                </linearGradient>

                <clipPath id={plotClipId}>
                  <rect x={PAD_L} y={PAD_T} width={PLOT_W} height={PLOT_H} />
                </clipPath>
              </defs>

              {/* Recessed Plot Border */}
              <rect
                x={PAD_L}
                y={PAD_T}
                width={PLOT_W}
                height={PLOT_H}
                fill="rgba(9,9,9,0.55)"
                stroke="rgba(242,240,233,0.1)"
                strokeWidth="1"
              />

              {/* Horizontal Output Level Gridlines & Labels */}
              {DB_AXIS_TICKS.map((db) => {
                const y = dbToY(db);
                return (
                  <g key={`y-${db}`}>
                    <line
                      x1={PAD_L}
                      y1={y}
                      x2={PAD_L + PLOT_W}
                      y2={y}
                      stroke={db === 0 ? 'rgba(242,240,233,0.18)' : 'rgba(242,240,233,0.07)'}
                      strokeWidth="1"
                      strokeDasharray={db === 0 || db === -60 ? undefined : '2 3'}
                    />
                    <text
                      x={PAD_L - 9}
                      y={y + 3.5}
                      textAnchor="end"
                      fontSize="10"
                      fill={db === 0 ? '#F2F0E9' : '#929292'}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {db === 0 ? '0' : db}
                    </text>
                  </g>
                );
              })}

              {/* Vertical Input Level Gridlines & Labels */}
              {DB_AXIS_TICKS.map((db) => {
                const x = dbToX(db);
                return (
                  <g key={`x-${db}`}>
                    <line
                      x1={x}
                      y1={PAD_T}
                      x2={x}
                      y2={PAD_T + PLOT_H}
                      stroke={db === 0 ? 'rgba(242,240,233,0.18)' : 'rgba(242,240,233,0.07)'}
                      strokeWidth="1"
                      strokeDasharray={db === 0 || db === -60 ? undefined : '2 3'}
                    />
                    <text
                      x={x}
                      y={PAD_T + PLOT_H + 17}
                      textAnchor="middle"
                      fontSize="10"
                      fill={db === 0 ? '#F2F0E9' : '#929292'}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {db === 0 ? '0 dB' : db}
                    </text>
                  </g>
                );
              })}

              {/* Axis Titles */}
              <text
                x={PAD_L + PLOT_W / 2}
                y={VIEW_H - 6}
                textAnchor="middle"
                fontSize="9.5"
                letterSpacing="0.16em"
                fill="#929292"
                fontFamily="JetBrains Mono, monospace"
              >
                INPUT LEVEL (dBFS)
              </text>
              <text
                x={14}
                y={PAD_T + PLOT_H / 2}
                textAnchor="middle"
                fontSize="9.5"
                letterSpacing="0.16em"
                fill="#929292"
                fontFamily="JetBrains Mono, monospace"
                transform={`rotate(-90 14 ${PAD_T + PLOT_H / 2})`}
              >
                OUTPUT LEVEL (dBFS)
              </text>

              {/* Clipped Plot Interior */}
              <g clipPath={`url(#${plotClipId})`}>
                {/* Cyan subtle ambient signal wash beneath active transfer curve */}
                <path d={curveUnderFillPath} fill={`url(#${cyanFillId})`} />

                {/* Gain Reduction Attenuation Pocket (between 1:1 unity and pre-makeup curve) */}
                {grZonePath && (
                  <path
                    className="dyn-gr-area"
                    d={grZonePath}
                    fill={`url(#${grDeltaId})`}
                  />
                )}

                {/* Unity 1:1 Transfer Reference Line */}
                <line
                  className="dyn-unity-line"
                  x1={dbToX(-60)}
                  y1={dbToY(-60)}
                  x2={dbToX(0)}
                  y2={dbToY(0)}
                  stroke="#D9A441"
                  strokeOpacity="0.48"
                  strokeWidth="1.25"
                  strokeDasharray="4 4"
                />

                {/* Subtle pre-makeup compressed reference contour when Makeup > 0 */}
                {activeParams.makeup > 0.1 && (
                  <path
                    d={preMakeupPath}
                    fill="none"
                    stroke="#00C8D8"
                    strokeOpacity="0.45"
                    strokeWidth="1.2"
                    strokeDasharray="3 3"
                  />
                )}

                {/* Luminous Gold Compressed Transfer Curve (dual-stroke without SVG blur filter) */}
                <path
                  d={transferCurvePath}
                  fill="none"
                  stroke="#FACD68"
                  strokeWidth="6.5"
                  strokeOpacity="0.16"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  className="dyn-transfer-curve"
                  d={transferCurvePath}
                  fill="none"
                  stroke="#FACD68"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Threshold Guide Crosshair */}
                <line
                  x1={thX}
                  y1={PAD_T}
                  x2={thX}
                  y2={PAD_T + PLOT_H}
                  stroke="rgba(250,205,104,0.28)"
                  strokeWidth="1"
                  strokeDasharray="3 4"
                />
                <line
                  x1={PAD_L}
                  y1={thY}
                  x2={PAD_L + PLOT_W}
                  y2={thY}
                  stroke="rgba(250,205,104,0.16)"
                  strokeWidth="1"
                  strokeDasharray="3 4"
                />

                {/* Live Cyan Signal Operating Point & Instantaneous GR Drop */}
                <g className="pointer-events-none">
                  {liveGrDb > 0.15 && (
                    <line
                      x1={sigX}
                      y1={sigUnityY}
                      x2={sigX}
                      y2={dbToY(liveInDb - liveGrDb)}
                      stroke="#00C8D8"
                      strokeWidth="2"
                      strokeOpacity="0.85"
                    />
                  )}
                  <line
                    x1={sigX}
                    y1={sigY}
                    x2={sigX}
                    y2={PAD_T + PLOT_H}
                    stroke="rgba(0,200,216,0.26)"
                    strokeWidth="1"
                  />
                  <line
                    x1={PAD_L}
                    y1={sigY}
                    x2={sigX}
                    y2={sigY}
                    stroke="rgba(0,200,216,0.26)"
                    strokeWidth="1"
                  />
                  <circle cx={sigX} cy={sigY} r="10" fill="rgba(0,200,216,0.2)" />
                  <circle
                    cx={sigX}
                    cy={sigY}
                    r="4.2"
                    fill="#00C8D8"
                    stroke="#090909"
                    strokeWidth="1.4"
                  />
                </g>
              </g>

              {/* Draggable Interactive Gold Threshold Point */}
              <g
                tabIndex={0}
                role="slider"
                aria-label={`Compressor Threshold ${formatDb(activeParams.threshold)}`}
                aria-valuemin={DYNAMICS_LIMITS.minThreshold}
                aria-valuemax={DYNAMICS_LIMITS.maxThreshold}
                aria-valuenow={activeParams.threshold}
                onPointerDown={handleThresholdPointerDown}
                onPointerMove={handleThresholdPointerMove}
                onPointerUp={handleThresholdPointerUp}
                onPointerCancel={handleThresholdPointerUp}
                onKeyDown={handleThresholdKeyDown}
                className="dyn-threshold-node touch-none cursor-ew-resize focus:outline-none"
              >
                <circle cx={thX} cy={thY} r="24" fill="transparent" />
                <circle
                  cx={thX}
                  cy={thY}
                  r={draggingThreshold ? 16 : 12}
                  fill="rgba(250,205,104,0.16)"
                />
                <circle
                  cx={thX}
                  cy={thY}
                  r="6.2"
                  fill="#090909"
                  stroke="#FACD68"
                  strokeWidth="2.3"
                />
                <circle cx={thX} cy={thY} r="2.1" fill="#FACD68" />
              </g>

              {/* Floating Threshold & Ratio Callout */}
              <g
                className="pointer-events-none"
                transform={`translate(${
                  badgeFlipLeft ? thX - 152 : thX + 14
                }, ${badgeFlipBelow ? thY + 12 : thY - 36})`}
              >
                <rect
                  x="0"
                  y="0"
                  width="138"
                  height="26"
                  rx="4"
                  fill="rgba(9,9,9,0.9)"
                  stroke="rgba(250,205,104,0.45)"
                  strokeWidth="1"
                />
                <text
                  x="9"
                  y="16.5"
                  fontSize="10"
                  fill="#FACD68"
                  fontFamily="JetBrains Mono, monospace"
                >
                  TH {formatDb(activeParams.threshold)} · {activeParams.ratio.toFixed(1)}:1
                </text>
              </g>

              {/* Subtle 1:1 Label */}
              <text
                x={dbToX(-8)}
                y={dbToY(-5.5)}
                textAnchor="end"
                fontSize="9"
                fill="rgba(217,164,65,0.75)"
                fontFamily="JetBrains Mono, monospace"
              >
                1:1 UNITY
              </text>
            </svg>
          </div>
        </div>

        {/* Right: Dedicated Vertical Input / GR / Output Meter Bank */}
        <div className="dyn-meters-bank lg:col-span-4 p-4 sm:p-5 flex flex-col justify-between gap-5 bg-obsidian/55">
          {/* Vertical Meter Columns */}
          <div className="flex-1 flex items-stretch justify-between gap-3 sm:gap-4 min-h-[220px]">
            <MeterColumn
              title="INPUT"
              leftPct={levelDbToMeterPct(meters.inputL)}
              rightPct={levelDbToMeterPct(meters.inputR)}
              peakPct={levelDbToMeterPct(meters.peakInput)}
              direction="bottom-up"
              scaleLabels={['0', '-12', '-24', '-36', '-48', '-60']}
            />

            <MeterColumn
              title="GR"
              leftPct={grDbToMeterPct(meters.grL)}
              rightPct={grDbToMeterPct(meters.grR)}
              peakPct={grDbToMeterPct(meters.peakGr)}
              direction="top-down"
              highlightGoldPeak
              scaleLabels={['0', '-4', '-8', '-12', '-18', '-24']}
            />

            <MeterColumn
              title="OUTPUT"
              leftPct={levelDbToMeterPct(meters.outputL)}
              rightPct={levelDbToMeterPct(meters.outputR)}
              peakPct={levelDbToMeterPct(meters.peakOutput)}
              direction="bottom-up"
              scaleLabels={['0', '-12', '-24', '-36', '-48', '-60']}
            />
          </div>

          {/* Synchronized Tabular Dynamics Readouts */}
          <div className="rounded-[var(--radius-md)] bg-obsidian border border-[var(--border-hairline)] p-3.5 space-y-2 text-xs type-mono">
            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-secondary">Input Peak</span>
              <span className="text-ink-primary">{formatDb(liveInDb)}FS</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-secondary">Output Peak</span>
              <span className="text-ink-primary">{formatDb(liveOutDb)}FS</span>
            </div>
            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[var(--border-hairline)]">
              <span className="text-ink-secondary">Gain Reduction</span>
              <span className="text-cyan-signal font-medium">
                {liveGrDb > 0.05 ? `−${liveGrDb.toFixed(1)} dB` : '0.0 dB'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-secondary">Makeup Gain</span>
              <span className="text-gold">{formatDb(activeParams.makeup, true)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Hardware Control Deck: 5 Calibrated ARCHON Rotary Knobs */}
      <div className="dyn-control-deck px-4 sm:px-6 py-5 border-t border-[var(--border-hairline)] bg-obsidian/85">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5 items-center">
          <RotaryKnob
            label="Threshold"
            normalizedValue={thresholdToNorm(activeParams.threshold)}
            displayValue={formatDb(activeParams.threshold)}
            defaultNormalized={thresholdToNorm(DEFAULT_DYNAMICS_PARAMS.threshold)}
            onInteractStart={notifyUserInteract}
            onChangeNormalized={(n) => updateParam('threshold', normToThreshold(n))}
          />

          <RotaryKnob
            label="Ratio"
            normalizedValue={ratioToNorm(activeParams.ratio)}
            displayValue={formatRatio(activeParams.ratio)}
            defaultNormalized={ratioToNorm(DEFAULT_DYNAMICS_PARAMS.ratio)}
            onInteractStart={notifyUserInteract}
            onChangeNormalized={(n) => updateParam('ratio', normToRatio(n))}
          />

          <RotaryKnob
            label="Attack"
            normalizedValue={attackToNorm(activeParams.attack)}
            displayValue={formatMs(activeParams.attack)}
            defaultNormalized={attackToNorm(DEFAULT_DYNAMICS_PARAMS.attack)}
            onInteractStart={notifyUserInteract}
            onChangeNormalized={(n) => updateParam('attack', normToAttack(n))}
          />

          <RotaryKnob
            label="Release"
            normalizedValue={releaseToNorm(activeParams.release)}
            displayValue={formatMs(activeParams.release)}
            defaultNormalized={releaseToNorm(DEFAULT_DYNAMICS_PARAMS.release)}
            onInteractStart={notifyUserInteract}
            onChangeNormalized={(n) => updateParam('release', normToRelease(n))}
          />

          <RotaryKnob
            label="Makeup"
            normalizedValue={makeupToNorm(activeParams.makeup)}
            displayValue={formatDb(activeParams.makeup, true)}
            defaultNormalized={makeupToNorm(DEFAULT_DYNAMICS_PARAMS.makeup)}
            onInteractStart={notifyUserInteract}
            onChangeNormalized={(n) => updateParam('makeup', normToMakeup(n))}
          />
        </div>
      </div>

      {/* Bottom Status Rail & Honest Illustrative Disclosure */}
      <div className="px-4 sm:px-6 py-2.5 border-t border-[var(--border-hairline)] bg-[var(--color-surface-deep)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] type-mono">
        <div className="flex items-center gap-2 text-ink-secondary">
          <span>Envelope:</span>
          <span className="text-gold">
            {formatMs(activeParams.attack)} / {formatMs(activeParams.release)}
          </span>
          <span aria-hidden="true" className="text-ink-primary/20">·</span>
          <span className="text-cyan-signal">Soft Knee</span>
        </div>

        <span className="dyn-interactive-badge text-ink-secondary">
          Interactive web visualization — illustrative dynamics model (does not process VST3 audio)
        </span>
      </div>
    </div>
  );
};

interface MeterColumnProps {
  title: string;
  leftPct: number;
  rightPct: number;
  peakPct: number;
  direction: 'bottom-up' | 'top-down';
  highlightGoldPeak?: boolean;
  scaleLabels: readonly string[];
}

const MeterColumn: React.FC<MeterColumnProps> = ({
  title,
  leftPct,
  rightPct,
  peakPct,
  direction,
  highlightGoldPeak = false,
  scaleLabels,
}) => {
  const isTopDown = direction === 'top-down';

  return (
    <div className="flex-1 flex flex-col items-center gap-2 min-w-0">
      <span className="type-mono text-[10px] tracking-[0.14em] text-ink-secondary uppercase">
        {title}
      </span>

      <div className="flex-1 w-full flex items-stretch justify-center gap-1.5 min-h-[168px]">
        {/* Subtle numeric scale */}
        <div
          aria-hidden="true"
          className="hidden sm:flex flex-col justify-between text-[8.5px] type-mono text-ink-secondary/75 pr-0.5 select-none"
        >
          {scaleLabels.map((lbl) => (
            <span key={lbl}>{lbl}</span>
          ))}
        </div>

        {/* Dual L / R Meter Channels */}
        {[leftPct, rightPct].map((pct, channelIdx) => (
          <div
            key={channelIdx}
            className="relative w-3 sm:w-3.5 rounded-[2px] bg-obsidian border border-[var(--border-hairline)] overflow-hidden"
          >
            {/* Cyan Signal Fill */}
            <div
              className="absolute inset-x-[1px] transition-[height] duration-75 ease-out"
              style={{
                height: `${pct.toFixed(1)}%`,
                ...(isTopDown
                  ? {
                      top: 0,
                      background:
                        'linear-gradient(180deg, rgba(0,200,216,0.95) 0%, rgba(0,200,216,0.45) 100%)',
                    }
                  : {
                      bottom: 0,
                      background:
                        'linear-gradient(0deg, rgba(0,200,216,0.38) 0%, rgba(0,200,216,0.92) 86%, rgba(250,205,104,0.95) 100%)',
                    }),
              }}
            />

            {/* Gold Peak Hold Tick */}
            {peakPct > 1 && (
              <div
                aria-hidden="true"
                className="absolute inset-x-0 h-[2px]"
                style={{
                  backgroundColor: highlightGoldPeak ? '#FACD68' : '#FACD68',
                  ...(isTopDown
                    ? { top: `calc(${Math.min(98, peakPct).toFixed(1)}% - 1px)` }
                    : { bottom: `calc(${Math.min(98, peakPct).toFixed(1)}% - 1px)` }),
                }}
              />
            )}

            {/* Subtle Segmented LED Groove Overlay */}
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(to bottom, transparent 0px, transparent 5px, rgba(9,9,9,0.55) 5px, rgba(9,9,9,0.55) 7px)',
              }}
            />
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3 text-[9px] type-mono text-ink-secondary/80">
        <span>L</span>
        <span>R</span>
      </div>
    </div>
  );
};
