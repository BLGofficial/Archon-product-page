import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { DESIGN_TOKENS } from '../../config/design-tokens';
import { createVisibilityRafLoop } from '../../utils/rafVisibilityLoop';
import {
  ceilingToNorm,
  clamp,
  computeDemoLoudnessReadouts,
  DEFAULT_LIMITER_PARAMS,
  formatDbtp,
  formatLufs,
  formatSignedDb,
  LimiterParams,
  lookaheadToNorm,
  normToCeiling,
  normToLookahead,
  normToRelease,
  normToThreshold,
  releaseToNorm,
  sampleDemoWaveformDb,
  SCREENSHOT_DEMO_LOUDNESS,
  thresholdToNorm,
} from './limiterMath';
import { RotaryKnob } from '../EQCurve/RotaryKnob';

export interface LimiterConsoleVisualizerProps {
  reducedMotion?: boolean;
  className?: string;
}

interface LimiterLiveState {
  inL: number;
  inR: number;
  outL: number;
  outR: number;
  grL: number;
  grR: number;
  peakIn: number;
  peakOut: number;
  peakGr: number;
  integratedLufs: number;
  shortTermLufs: number;
  truePeakDbtp: number;
  gainReductionDb: number;
  activeMetric: 'integrated' | 'shortTerm' | 'truePeak' | 'gr';
}

const DB_SCALE_TICKS: readonly number[] = [0, -10, -20, -30, -40, -50, -60];

function dbToPct(db: number): number {
  return clamp(((db + 60) / 60) * 100, 0, 100);
}

function grToPct(grDb: number): number {
  return clamp((grDb / 18) * 100, 0, 100);
}

/**
 * ARCHON Limiter / Loudness Mastering Monitoring Console (Illustrative Web Demo).
 * Faithfully mirrors the supplied 05 Limiter screenshot:
 * - Scrolling waveform history with top-down gain-reduction overlay
 * - L/R Input, Gain Reduction, and L/R Output vertical meters
 * - Loudness information panel initialized to -14.0 LUFS / -13.2 LUFS / -1.0 dBTP / 1.4 dB GR
 * - Four hardware rotary controls: Threshold, Ceiling, Release, Lookahead
 */
export const LimiterConsoleVisualizer: React.FC<LimiterConsoleVisualizerProps> = ({
  reducedMotion = false,
  className = '',
}) => {
  const [params, setParams] = useState<LimiterParams>(DEFAULT_LIMITER_PARAMS);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [activeMetric, setActiveMetric] = useState<LimiterLiveState['activeMetric']>('integrated');

  const shellRef = useRef<HTMLDivElement | null>(null);
  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const paramsRef = useRef<LimiterParams>(params);
  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  const [live, setLive] = useState<LimiterLiveState>({
    inL: -12.4,
    inR: -13.1,
    outL: -6.8,
    outR: -7.2,
    grL: SCREENSHOT_DEMO_LOUDNESS.gainReductionDb,
    grR: SCREENSHOT_DEMO_LOUDNESS.gainReductionDb * 0.92,
    peakIn: -4.2,
    peakOut: SCREENSHOT_DEMO_LOUDNESS.truePeakDbtp,
    peakGr: SCREENSHOT_DEMO_LOUDNESS.gainReductionDb,
    integratedLufs: SCREENSHOT_DEMO_LOUDNESS.integratedLufs,
    shortTermLufs: SCREENSHOT_DEMO_LOUDNESS.shortTermLufs,
    truePeakDbtp: SCREENSHOT_DEMO_LOUDNESS.truePeakDbtp,
    gainReductionDb: SCREENSHOT_DEMO_LOUDNESS.gainReductionDb,
    activeMetric: 'integrated',
  });

  // Update static demonstration values cleanly when reducedMotion or paused and controls change
  useEffect(() => {
    if (!reducedMotion && !isPaused) return;
    const readouts = computeDemoLoudnessReadouts(params, 0);
    setLive((prev) => ({
      ...prev,
      integratedLufs: readouts.integratedLufs,
      shortTermLufs: readouts.shortTermLufs,
      truePeakDbtp: readouts.truePeakDbtp,
      gainReductionDb: readouts.gainReductionDb,
      grL: readouts.gainReductionDb,
      grR: readouts.gainReductionDb * 0.92,
      peakGr: readouts.gainReductionDb,
      peakOut: readouts.truePeakDbtp,
    }));
  }, [params, reducedMotion, isPaused]);

  // Smooth scrolling waveform history + synchronized meter ballistics (viewport-gated)
  useEffect(() => {
    const canvas = waveCanvasRef.current;
    const shellEl = shellRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { goldSignal, metallicAmber, spectrumCyan, signalAlert } = DESIGN_TOKENS.colors;

    let width = 0;
    let height = 0;
    let rafId = 0;
    let isVisible = true;
    let scrollClock = 12.4;
    let lastNow = performance.now();
    let uiTimer = 0;

    let smoothInt: number = SCREENSHOT_DEMO_LOUDNESS.integratedLufs;
    let smoothSt: number = SCREENSHOT_DEMO_LOUDNESS.shortTermLufs;
    let smoothGr: number = SCREENSHOT_DEMO_LOUDNESS.gainReductionDb;
    let peakIn = -5.4;
    let peakOut: number = SCREENSHOT_DEMO_LOUDNESS.truePeakDbtp;
    let peakGr: number = SCREENSHOT_DEMO_LOUDNESS.gainReductionDb;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawWaveformHistory = (timeHead: number) => {
      ctx.clearRect(0, 0, width, height);

      const p = paramsRef.current;
      const padL = 10;
      const padR = 44;
      const padT = 14;
      const padB = 18;
      const plotW = Math.max(10, width - padL - padR);
      const plotH = Math.max(10, height - padT - padB);

      const dbToY = (db: number) => padT + (clamp(-db, 0, 60) / 60) * plotH;

      // Recessed dark frame & horizontal dB gridlines
      ctx.fillStyle = 'rgba(9, 9, 9, 0.58)';
      ctx.fillRect(padL, padT, plotW, plotH);

      ctx.font = '9.5px "JetBrains Mono", monospace';
      DB_SCALE_TICKS.forEach((db) => {
        const y = dbToY(db);
        ctx.strokeStyle = db === 0 ? 'rgba(242,240,233,0.18)' : 'rgba(242,240,233,0.065)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(padL + plotW, y);
        ctx.stroke();

        ctx.fillStyle = db === 0 ? '#F2F0E9' : '#929292';
        ctx.textAlign = 'left';
        ctx.fillText(db === 0 ? '0 dB' : `${db}`, padL + plotW + 7, y + 3);
      });

      // Vertical time gridlines scrolling subtly right-to-left
      const secSpan = 6.5;
      const pxPerSec = plotW / secSpan;
      const firstTickSec = Math.floor(timeHead - secSpan);
      ctx.strokeStyle = 'rgba(242,240,233,0.045)';
      for (let s = firstTickSec; s <= Math.ceil(timeHead); s++) {
        const x = padL + plotW - (timeHead - s) * pxPerSec;
        if (x >= padL && x <= padL + plotW) {
          ctx.beginPath();
          ctx.moveTo(x, padT);
          ctx.lineTo(x, padT + plotH);
          ctx.stroke();
        }
      }

      // Compute scrolling waveform + gain-reduction envelope samples
      const cols = Math.min(260, Math.max(120, Math.floor(plotW / 2.2)));
      const wavePoints: { x: number; y: number; grDb: number }[] = [];

      const makeupPush = Math.max(0, -p.threshold * 0.55);
      const releaseSmoothing = clamp(p.release / 500, 0.05, 1);
      const lookaheadLead = p.lookahead * 0.014;
      let envGr = 0;

      for (let i = 0; i <= cols; i++) {
        const norm = i / cols; // 0 = oldest (left), 1 = newest (right)
        const sampleTime = timeHead - (1 - norm) * secSpan;

        const rawDb = sampleDemoWaveformDb(sampleTime);
        const lookDb = sampleDemoWaveformDb(sampleTime + lookaheadLead);
        const drivenPeak = Math.max(rawDb, lookDb * 0.96) + makeupPush;

        const instantGr = Math.max(0, drivenPeak - p.ceiling);
        const decayFactor = 0.08 + (1 - releaseSmoothing) * 0.28;
        envGr = instantGr > envGr ? instantGr : envGr + (instantGr - envGr) * decayFactor;

        const limitedDb = clamp(drivenPeak - envGr, -60, p.ceiling);
        wavePoints.push({
          x: padL + norm * plotW,
          y: dbToY(limitedDb),
          grDb: clamp(envGr, 0, 18),
        });
      }

      // Clipped interior rendering
      ctx.save();
      ctx.beginPath();
      ctx.rect(padL, padT, plotW, plotH);
      ctx.clip();

      // 1. Scrolling Cyan Waveform Body Fill (matching ARCHON Limiter screenshot)
      const waveFill = ctx.createLinearGradient(0, padT, 0, padT + plotH);
      waveFill.addColorStop(0, 'rgba(217, 164, 65, 0.44)');
      waveFill.addColorStop(0.24, 'rgba(0, 200, 216, 0.42)');
      waveFill.addColorStop(0.75, 'rgba(0, 200, 216, 0.16)');
      waveFill.addColorStop(1, 'rgba(0, 200, 216, 0.02)');

      ctx.beginPath();
      ctx.moveTo(padL, padT + plotH);
      for (let i = 0; i < wavePoints.length; i++) {
        ctx.lineTo(wavePoints[i].x, wavePoints[i].y);
      }
      ctx.lineTo(padL + plotW, padT + plotH);
      ctx.closePath();
      ctx.fillStyle = waveFill;
      ctx.fill();

      // Crisp cyan/amber waveform ridge line
      ctx.beginPath();
      for (let i = 0; i < wavePoints.length; i++) {
        const pt = wavePoints[i];
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = spectrumCyan;
      ctx.lineWidth = 1.45;
      ctx.stroke();

      // 2. Top-Down Gain Reduction Envelope Fill & Signal Trace (matches red/amber GR trace in screenshot)
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      for (let i = 0; i < wavePoints.length; i++) {
        const pt = wavePoints[i];
        const grY = padT + (pt.grDb / 22) * plotH * 0.55;
        ctx.lineTo(pt.x, grY);
      }
      ctx.lineTo(padL + plotW, padT);
      ctx.closePath();
      ctx.fillStyle = 'rgba(232, 92, 74, 0.16)';
      ctx.fill();

      ctx.beginPath();
      for (let i = 0; i < wavePoints.length; i++) {
        const pt = wavePoints[i];
        const grY = padT + (pt.grDb / 22) * plotH * 0.55;
        if (i === 0) ctx.moveTo(pt.x, grY);
        else ctx.lineTo(pt.x, grY);
      }
      ctx.strokeStyle = signalAlert;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // 3. Ceiling Reference Line (Gold) & Threshold Guide Line (Amber Dashed)
      const ceilingY = dbToY(p.ceiling);
      ctx.strokeStyle = goldSignal;
      ctx.lineWidth = 1.15;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(padL, ceilingY);
      ctx.lineTo(padL + plotW, ceilingY);
      ctx.stroke();

      const threshY = dbToY(p.threshold);
      ctx.strokeStyle = metallicAmber;
      ctx.globalAlpha = 0.55;
      ctx.setLineDash([2, 4]);
      ctx.beginPath();
      ctx.moveTo(padL, threshY);
      ctx.lineTo(padL + plotW, threshY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;

      ctx.restore();

      // Plot frame border
      ctx.strokeStyle = 'rgba(242,240,233,0.12)';
      ctx.lineWidth = 1;
      ctx.strokeRect(padL, padT, plotW, plotH);

      // Subtle Threshold / Ceiling Corner Callouts
      ctx.font = '9px "JetBrains Mono", monospace';
      ctx.fillStyle = goldSignal;
      ctx.textAlign = 'left';
      ctx.fillText(`CEILING ${formatDbtp(p.ceiling)}`, padL + 8, padT + plotH - 7);
      ctx.fillStyle = metallicAmber;
      ctx.textAlign = 'right';
      ctx.fillText(`THRESHOLD ${formatSignedDb(p.threshold)}`, padL + plotW - 8, padT + plotH - 7);
    };

    resize();
    drawWaveformHistory(scrollClock);

    if (reducedMotion || isPaused) {
      const onResizeStatic = () => {
        resize();
        drawWaveformHistory(scrollClock);
      };
      window.addEventListener('resize', onResizeStatic);
      return () => window.removeEventListener('resize', onResizeStatic);
    }

    const onResize = () => resize();
    window.addEventListener('resize', onResize);

    const stopLoop = createVisibilityRafLoop({
      element: shellEl ?? canvas,
      rootMargin: '120px 0px',
      onVisibilityChange: (active) => {
        if (active) lastNow = performance.now();
      },
      onFrame: (now) => {
        const dt = Math.min(0.05, Math.max(0.004, (now - lastNow) / 1000));
        lastNow = now;

        scrollClock += dt * 0.85;
        drawWaveformHistory(scrollClock);

        const p = paramsRef.current;
        const sampleL = sampleDemoWaveformDb(scrollClock);
        const sampleR = sampleDemoWaveformDb(scrollClock - 0.045) - 0.5;
        const makeupPush = Math.max(0, -p.threshold * 0.55);

        const grL = clamp(Math.max(0, sampleL + makeupPush - p.ceiling), 0, 14);
        const grR = clamp(Math.max(0, sampleR + makeupPush - p.ceiling), 0, 14);
        const outL = clamp(sampleL + makeupPush - grL, -60, p.ceiling);
        const outR = clamp(sampleR + makeupPush - grR, -60, p.ceiling);

        const maxIn = Math.max(sampleL, sampleR);
        const maxOut = Math.max(outL, outR);
        const maxGr = Math.max(grL, grR);

        peakIn = maxIn > peakIn ? maxIn : peakIn - dt * 5.5;
        peakOut = maxOut > peakOut ? maxOut : peakOut - dt * 4.5;
        peakGr = maxGr > peakGr ? maxGr : Math.max(0, peakGr - dt * (1.8 + 180 / p.release));

        const dynamicPulse = Math.sin(scrollClock * 0.9) * 0.5 + (maxGr > 1.2 ? 0.35 : 0);
        const targetReadouts = computeDemoLoudnessReadouts(p, dynamicPulse);

        // Smooth controlled numeric readout transitions
        smoothInt += (targetReadouts.integratedLufs - smoothInt) * (dt * 2.4);
        smoothSt += (targetReadouts.shortTermLufs - smoothSt) * (dt * 3.8);
        smoothGr += (targetReadouts.gainReductionDb - smoothGr) * (dt * 4.5);

        uiTimer += dt;
        if (uiTimer >= 0.05) {
          uiTimer = 0;
          setLive({
            inL: sampleL,
            inR: sampleR,
            outL,
            outR,
            grL,
            grR,
            peakIn: clamp(peakIn, -60, 0),
            peakOut: clamp(peakOut, -60, p.ceiling),
            peakGr: clamp(peakGr, 0, 18),
            integratedLufs: Math.round(smoothInt * 10) / 10,
            shortTermLufs: Math.round(smoothSt * 10) / 10,
            truePeakDbtp: targetReadouts.truePeakDbtp,
            gainReductionDb: Math.round(smoothGr * 10) / 10,
            activeMetric: maxGr > 1.6 ? 'gr' : 'shortTerm',
          });
        }
      },
    });

    return () => {
      stopLoop();
      window.removeEventListener('resize', onResize);
    };
  }, [reducedMotion, isPaused]);

  const updateParam = useCallback(
    <K extends keyof LimiterParams>(
      key: K,
      value: LimiterParams[K],
      highlight: LimiterLiveState['activeMetric']
    ) => {
      setActiveMetric(highlight);
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const handleReset = useCallback(() => {
    setActiveMetric('integrated');
    setParams(DEFAULT_LIMITER_PARAMS);
  }, []);

  const highlightedKey = useMemo(() => {
    if (isPaused || reducedMotion) return activeMetric;
    return activeMetric;
  }, [activeMetric, isPaused, reducedMotion]);

  return (
    <div
      ref={shellRef}
      className={`limiter-console-shell rounded-[var(--radius-lg)] archon-surface-elevated border border-[var(--border-metallic)] overflow-hidden shadow-[var(--shadow-deep)] ${className}`.trim()}
    >
      {/* Top Plugin Module Header matching ARCHON Limiter Interface */}
      <div className="px-4 sm:px-6 py-4 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-4 bg-obsidian/70">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="w-[2px] h-5 bg-gold rounded-full" />
          <div className="flex items-baseline gap-3">
            <span className="font-display text-sm sm:text-base font-medium text-ink-primary tracking-[0.04em] uppercase">
              Limiter / Loudness
            </span>
            <span className="type-mono text-[10px] tracking-[0.16em] text-gold hidden sm:inline">
              05 · TRUE PEAK CEILING
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {!reducedMotion && (
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              aria-label={isPaused ? 'Resume waveform scrolling' : 'Pause waveform scrolling'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-obsidian text-[11px] type-mono text-ink-secondary hover:text-gold hover:border-[var(--border-metallic-gold)] transition-colors cursor-pointer"
            >
              {isPaused ? (
                <>
                  <Play className="w-3 h-3 text-gold" />
                  <span>Resume</span>
                </>
              ) : (
                <>
                  <Pause className="w-3 h-3 text-gold" />
                  <span>Pause</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={handleReset}
            title="Reset Limiter controls to reference values"
            aria-label="Reset Limiter controls to reference calibration"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-obsidian text-[11px] type-mono text-ink-secondary hover:text-gold hover:border-[var(--border-metallic-gold)] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>

      {/* Main Split Monitoring Stage: Scrolling Waveform History + Metering / Loudness Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 bg-[var(--color-surface-deep)]">
        {/* Left: Scrolling Waveform History Canvas */}
        <div className="lg:col-span-7 p-4 sm:p-5 border-b lg:border-b-0 lg:border-r border-[var(--border-hairline)] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2 text-[11px] type-mono">
            <span className="text-ink-primary tracking-[0.12em] uppercase">
              Scrolling Waveform History
            </span>
            <div className="flex items-center gap-3 text-[10px]">
              <span className="inline-flex items-center gap-1.5 text-cyan-signal">
                <span aria-hidden="true" className="w-2 h-2 rounded-full bg-cyan-signal" />
                Signal
              </span>
              <span className="inline-flex items-center gap-1.5 text-signal-alert">
                <span aria-hidden="true" className="w-2 h-2 rounded-full bg-signal-alert" />
                Gain Reduction
              </span>
            </div>
          </div>

          <div className="relative w-full h-[220px] sm:h-[280px] lg:h-[310px]">
            <canvas
              ref={waveCanvasRef}
              role="img"
              aria-label={`Scrolling illustrative waveform history showing ceiling at ${formatDbtp(params.ceiling)} and gain reduction response`}
              className="w-full h-full block"
            />
          </div>

          <p className="text-[11px] type-mono text-ink-secondary">
            Illustrative synthetic waveform trace — demonstrates limiter ceiling and gain-reduction
            monitoring visually without real-time audio analysis.
          </p>
        </div>

        {/* Right: Input / Gain Reduction / Output Meters + Loudness Information Panel */}
        <div className="limiter-meters-col lg:col-span-5 p-4 sm:p-5 bg-obsidian/55 flex flex-col justify-between gap-5">
          {/* Vertical Dual-Channel Meter Bank */}
          <div className="grid grid-cols-3 gap-3 sm:gap-4 min-h-[195px]">
            <LimiterMeterColumn
              title="INPUT"
              leftPct={dbToPct(live.inL)}
              rightPct={dbToPct(live.inR)}
              peakPct={dbToPct(live.peakIn)}
              direction="bottom-up"
              scale={['0', '-12', '-24', '-40', '-60']}
            />
            <LimiterMeterColumn
              title="GAIN RED."
              leftPct={grToPct(live.grL)}
              rightPct={grToPct(live.grR)}
              peakPct={grToPct(live.peakGr)}
              direction="top-down"
              isGr
              scale={['0', '-3', '-6', '-12', '-18']}
            />
            <LimiterMeterColumn
              title="OUTPUT"
              leftPct={dbToPct(live.outL)}
              rightPct={dbToPct(live.outR)}
              peakPct={dbToPct(live.peakOut)}
              direction="bottom-up"
              scale={['0', '-12', '-24', '-40', '-60']}
            />
          </div>

          {/* Loudness Information Panel (Exact Reference Display Values & Gold Active Highlights) */}
          <div className="limiter-loudness-panel rounded-[var(--radius-md)] bg-obsidian border border-[var(--border-subtle)] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-hairline)]">
              <span className="type-mono text-[10px] tracking-[0.16em] text-gold uppercase">
                Loudness Monitor
              </span>
              <span className="type-mono text-[10px] text-ink-secondary">Demo Values</span>
            </div>

            {/* Primary Large LUFS Readouts matching ARCHON Limiter Screenshot */}
            <div className="grid grid-cols-2 gap-3">
              <div
                className={`rounded-[var(--radius-sm)] px-3 py-2.5 border transition-colors ${
                  highlightedKey === 'integrated'
                    ? 'border-[var(--border-metallic-gold)] bg-gold/8'
                    : 'border-[var(--border-hairline)] bg-[var(--color-surface-deep)]'
                }`}
              >
                <div className="type-mono text-[10px] text-ink-secondary uppercase tracking-[0.1em]">
                  Integrated
                </div>
                <div className="type-mono text-base sm:text-lg font-semibold text-gold mt-0.5 transition-colors">
                  {formatLufs(live.integratedLufs)}
                </div>
              </div>

              <div
                className={`rounded-[var(--radius-sm)] px-3 py-2.5 border transition-colors ${
                  highlightedKey === 'shortTerm' || live.activeMetric === 'shortTerm'
                    ? 'border-[var(--border-metallic-gold)] bg-gold/8'
                    : 'border-[var(--border-hairline)] bg-[var(--color-surface-deep)]'
                }`}
              >
                <div className="type-mono text-[10px] text-ink-secondary uppercase tracking-[0.1em]">
                  Short-term
                </div>
                <div className="type-mono text-base sm:text-lg font-semibold text-ink-primary mt-0.5">
                  {formatLufs(live.shortTermLufs)}
                </div>
              </div>
            </div>

            {/* Secondary True Peak & Gain Reduction Numeric Readouts */}
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs type-mono">
              <div
                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-[var(--radius-sm)] border transition-colors ${
                  highlightedKey === 'truePeak'
                    ? 'border-[var(--border-metallic-gold)] bg-gold/8'
                    : 'border-[var(--border-hairline)] bg-[var(--color-surface-deep)]'
                }`}
              >
                <dt className="text-ink-secondary">True peak</dt>
                <dd className="text-gold font-medium">{formatDbtp(live.truePeakDbtp)}</dd>
              </div>

              <div
                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-[var(--radius-sm)] border transition-colors ${
                  highlightedKey === 'gr' || live.activeMetric === 'gr'
                    ? 'border-[var(--border-metallic-gold)] bg-gold/8'
                    : 'border-[var(--border-hairline)] bg-[var(--color-surface-deep)]'
                }`}
              >
                <dt className="text-ink-secondary">Gain red.</dt>
                <dd className="text-cyan-signal font-medium">
                  {live.gainReductionDb.toFixed(1)} dB
                </dd>
              </div>
            </dl>

            <p className="text-[10.5px] text-ink-secondary leading-relaxed pt-1 border-t border-[var(--border-hairline)]">
              Demonstration display values modeled on the ARCHON reference capture (−14.0 LUFS /
              −13.2 LUFS / −1.0 dBTP / 1.4 dB GR) — not measured live audio or guaranteed mastering
              results.
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Hardware Control Deck: Threshold, Ceiling, Release, Lookahead */}
      <div className="limiter-control-deck px-4 sm:px-6 py-5 border-t border-[var(--border-hairline)] bg-obsidian/85">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-center">
          <RotaryKnob
            label="Threshold"
            normalizedValue={thresholdToNorm(params.threshold)}
            displayValue={formatSignedDb(params.threshold)}
            defaultNormalized={thresholdToNorm(DEFAULT_LIMITER_PARAMS.threshold)}
            onChangeNormalized={(n) => updateParam('threshold', normToThreshold(n), 'integrated')}
          />

          <RotaryKnob
            label="Ceiling"
            normalizedValue={ceilingToNorm(params.ceiling)}
            displayValue={formatDbtp(params.ceiling)}
            defaultNormalized={ceilingToNorm(DEFAULT_LIMITER_PARAMS.ceiling)}
            onChangeNormalized={(n) => updateParam('ceiling', normToCeiling(n), 'truePeak')}
          />

          <RotaryKnob
            label="Release"
            normalizedValue={releaseToNorm(params.release)}
            displayValue={`${Math.round(params.release)} ms`}
            defaultNormalized={releaseToNorm(DEFAULT_LIMITER_PARAMS.release)}
            onChangeNormalized={(n) => updateParam('release', normToRelease(n), 'gr')}
          />

          <RotaryKnob
            label="Lookahead"
            normalizedValue={lookaheadToNorm(params.lookahead)}
            displayValue={`${params.lookahead.toFixed(1)} ms`}
            defaultNormalized={lookaheadToNorm(DEFAULT_LIMITER_PARAMS.lookahead)}
            onChangeNormalized={(n) => updateParam('lookahead', normToLookahead(n), 'gr')}
          />
        </div>
      </div>
    </div>
  );
};

interface LimiterMeterColumnProps {
  title: string;
  leftPct: number;
  rightPct: number;
  peakPct: number;
  direction: 'bottom-up' | 'top-down';
  isGr?: boolean;
  scale: readonly string[];
}

const LimiterMeterColumn: React.FC<LimiterMeterColumnProps> = ({
  title,
  leftPct,
  rightPct,
  peakPct,
  direction,
  isGr = false,
  scale,
}) => {
  const isTopDown = direction === 'top-down';

  return (
    <div className="flex flex-col items-center gap-2 min-w-0">
      <span className="type-mono text-[9.5px] tracking-[0.12em] text-ink-secondary uppercase text-center">
        {title}
      </span>

      <div className="flex-1 w-full flex items-stretch justify-center gap-1.5 min-h-[152px]">
        <div
          aria-hidden="true"
          className="hidden sm:flex flex-col justify-between text-[8.5px] type-mono text-ink-secondary/75 pr-0.5 select-none"
        >
          {scale.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>

        {[leftPct, rightPct].map((pct, idx) => (
          <div
            key={idx}
            className="relative w-3 sm:w-3.5 rounded-[2px] bg-obsidian border border-[var(--border-hairline)] overflow-hidden"
          >
            <div
              className="absolute inset-x-[1px] transition-[height] duration-75 ease-out"
              style={{
                height: `${pct.toFixed(1)}%`,
                ...(isTopDown
                  ? {
                      top: 0,
                      background: isGr
                        ? 'linear-gradient(180deg, rgba(232,92,74,0.92) 0%, rgba(250,205,104,0.82) 48%, rgba(0,200,216,0.58) 100%)'
                        : 'linear-gradient(180deg, rgba(0,200,216,0.95) 0%, rgba(0,200,216,0.45) 100%)',
                    }
                  : {
                      bottom: 0,
                      background:
                        'linear-gradient(0deg, rgba(0,200,216,0.36) 0%, rgba(0,200,216,0.92) 86%, rgba(250,205,104,0.95) 100%)',
                    }),
              }}
            />

            {peakPct > 1 && (
              <div
                aria-hidden="true"
                className="absolute inset-x-0 h-[2px] bg-gold"
                style={
                  isTopDown
                    ? { top: `calc(${Math.min(98, peakPct).toFixed(1)}% - 1px)` }
                    : { bottom: `calc(${Math.min(98, peakPct).toFixed(1)}% - 1px)` }
                }
              />
            )}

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
