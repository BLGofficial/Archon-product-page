import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { DESIGN_TOKENS } from '../../config/design-tokens';
import { createVisibilityRafLoop } from '../../utils/rafVisibilityLoop';
import { StereoRevealState } from '../../animations/timelines/stereoTimeline';
import {
  clamp,
  classifyStereoState,
  computePhaseCorrelation,
  createStereoParticles,
  DEFAULT_STEREO_PARAMS,
  formatCorrelation,
  formatPan,
  formatWidth,
  STEREO_BAND_LABELS,
  STEREO_PRESETS,
  StereoParams,
  StereoPresetKey,
} from './stereoMath';
import { RotaryKnob } from '../EQCurve/RotaryKnob';

export interface StereoVectorscopeVisualizerProps {
  reducedMotion?: boolean;
  /** Scroll choreography state for Step 2 (signal emergence) and Step 3 (width expansion) */
  revealState?: StereoRevealState;
  /** Callback invoked when the user interacts with any preset or knob */
  onUserInteract?: () => void;
  className?: string;
}

const FULL_REVEAL: StereoRevealState = {
  signalReveal: 1,
  widthPreview: null,
};

const PRESET_ORDER: readonly StereoPresetKey[] = ['narrow', 'centered', 'wide'];

/**
 * Interactive ARCHON Stereo Imaging 3D Vectorscope & Phase Correlation Visualizer.
 * Geometrically locked inside a strictly circular 1:1 polar coordinate frame with
 * canvas clipping and polar radius bounds so particles never distort or escape the container.
 */
export const StereoVectorscopeVisualizer: React.FC<StereoVectorscopeVisualizerProps> = ({
  reducedMotion = false,
  revealState = FULL_REVEAL,
  onUserInteract,
  className = '',
}) => {
  const [params, setParams] = useState<StereoParams>(DEFAULT_STEREO_PARAMS);
  const [hasInteracted, setHasInteracted] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef(createStereoParticles(420));
  const staticRedrawRef = useRef<(() => void) | null>(null);

  const effectiveReveal = reducedMotion ? FULL_REVEAL : revealState;

  const activeParams = useMemo<StereoParams>(() => {
    if (effectiveReveal.widthPreview === null || hasInteracted) {
      return params;
    }
    return { ...params, width: effectiveReveal.widthPreview };
  }, [params, effectiveReveal.widthPreview, hasInteracted]);

  const activeStateKey = useMemo(
    () => classifyStereoState(activeParams.width),
    [activeParams.width]
  );

  const correlation = useMemo(() => computePhaseCorrelation(activeParams), [activeParams]);

  // Keep refs updated for smooth, viewport-gated Canvas animation without restarting loops
  const paramsRef = useRef<StereoParams>(activeParams);
  const signalRevealRef = useRef<number>(effectiveReveal.signalReveal);
  useEffect(() => {
    paramsRef.current = activeParams;
    signalRevealRef.current = effectiveReveal.signalReveal;
  }, [activeParams, effectiveReveal.signalReveal]);

  const notifyInteract = useCallback(() => {
    if (!hasInteracted) setHasInteracted(true);
    onUserInteract?.();
  }, [hasInteracted, onUserInteract]);

  const updateParam = useCallback(
    <K extends keyof StereoParams>(key: K, value: StereoParams[K]) => {
      notifyInteract();
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [notifyInteract]
  );

  const updateBand = useCallback(
    (index: 0 | 1 | 2 | 3, value: number) => {
      notifyInteract();
      setParams((prev) => {
        const nextBands: [number, number, number, number] = [...prev.bands];
        nextBands[index] = value;
        return { ...prev, bands: nextBands };
      });
    },
    [notifyInteract]
  );

  const applyPreset = useCallback(
    (key: StereoPresetKey) => {
      notifyInteract();
      const preset = STEREO_PRESETS[key].params;
      setParams({
        ...preset,
        bands: [...preset.bands],
      });
    },
    [notifyInteract]
  );

  const handleReset = useCallback(() => {
    applyPreset('centered');
  }, [applyPreset]);

  // Geometrically locked 3D Particle Stereo Vectorscope Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { goldSignal, metallicAmber, spectrumCyan } = DESIGN_TOKENS.colors;
    const particles = particlesRef.current;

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

    const drawVectorscope = (t: number) => {
      ctx.clearRect(0, 0, width, height);

      const p = paramsRef.current;
      const reveal = clamp(signalRevealRef.current, 0, 1);

      const cx = width * 0.5;
      const cy = height * 0.5;
      // Strict circular radius so geometry never distorts regardless of container dimensions
      const radius = Math.floor(Math.min(width, height) * 0.43);
      if (radius < 20) return;

      const widthNorm = clamp(p.width / 100, 0, 2); // 0..2
      const panRad = (clamp(p.pan, -50, 50) / 50) * (Math.PI * 0.24); // +/- 43 deg toward L / R
      const spaceNorm = clamp(p.space / 100, 0, 1);

      // 1. Outer Metallic Circular Bezel & Subtle Atmospheric Radial Well
      const wellGrad = ctx.createRadialGradient(cx, cy, radius * 0.05, cx, cy, radius);
      wellGrad.addColorStop(0, 'rgba(0, 200, 216, 0.085)');
      wellGrad.addColorStop(0.55, 'rgba(11, 13, 16, 0.92)');
      wellGrad.addColorStop(1, 'rgba(9, 9, 9, 1)');

      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = wellGrad;
      ctx.fill();

      // Concentric polar reticle rings
      [1, 0.72, 0.44].forEach((scale, idx) => {
        ctx.beginPath();
        ctx.arc(cx, cy, radius * scale, 0, Math.PI * 2);
        ctx.strokeStyle =
          idx === 0 ? 'rgba(242, 240, 233, 0.2)' : 'rgba(242, 240, 233, 0.075)';
        ctx.lineWidth = idx === 0 ? 1.25 : 1;
        ctx.stroke();
      });

      // Polar Axes: Vertical (M), Horizontal (S), +/-45 deg (L / R)
      ctx.save();
      ctx.strokeStyle = 'rgba(242, 240, 233, 0.09)';
      ctx.lineWidth = 1;
      const diag = radius * Math.SQRT1_2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - radius);
      ctx.lineTo(cx, cy + radius);
      ctx.moveTo(cx - radius, cy);
      ctx.lineTo(cx + radius, cy);
      ctx.moveTo(cx - diag, cy - diag);
      ctx.lineTo(cx + diag, cy + diag);
      ctx.moveTo(cx + diag, cy - diag);
      ctx.lineTo(cx - diag, cy + diag);
      ctx.stroke();
      ctx.restore();

      // Outer L / M / R / S Axis Labels (positioned safely outside bezel)
      ctx.save();
      ctx.fillStyle = '#929292';
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('M', cx, cy - radius - 12);
      ctx.fillText('L', cx - diag - 11, cy - diag - 8);
      ctx.fillText('R', cx + diag + 11, cy - diag - 8);
      ctx.fillText('−S', cx - radius - 14, cy);
      ctx.fillText('+S', cx + radius + 14, cy);
      ctx.restore();

      // Upper Rim Gold Pan Indicator Arc
      if (Math.abs(p.pan) >= 2) {
        const topAngle = -Math.PI * 0.5;
        const targetAngle = topAngle + panRad;
        ctx.save();
        ctx.beginPath();
        ctx.arc(
          cx,
          cy,
          radius + 3.5,
          Math.min(topAngle, targetAngle),
          Math.max(topAngle, targetAngle)
        );
        ctx.strokeStyle = goldSignal;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.restore();
      }

      // 2. Strictly Clipped Interior: 3D Depth Rings + Cyan Particle Starburst Field
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius - 1, 0, Math.PI * 2);
      ctx.clip();

      // 3D Space Latitude Ellipses (open dynamically as Space increases)
      if (spaceNorm > 0.04) {
        const tiltY = 0.16 + spaceNorm * 0.34;
        ctx.strokeStyle = `rgba(0, 200, 216, ${(0.06 + spaceNorm * 0.14).toFixed(3)})`;
        ctx.lineWidth = 1;
        [0.42, 0.72].forEach((scale) => {
          ctx.beginPath();
          ctx.ellipse(cx, cy, radius * scale, radius * scale * tiltY, panRad * 0.45, 0, Math.PI * 2);
          ctx.stroke();
        });
      }

      if (reveal > 0.01) {
        // Compute projected 3D particle positions bounded strictly inside the circular vectorscope
        const cosPan = Math.cos(panRad);
        const sinPan = Math.sin(panRad);

        // Starburst harmonic filaments radiating from core (matches ARCHON screenshot aesthetic)
        ctx.save();
        ctx.lineWidth = 0.85;

        for (let i = 0; i < particles.length; i++) {
          const pt = particles[i];
          const bandW = clamp(p.bands[pt.bandIndex] / 100, 0, 2);
          // Blend global width with band-specific width
          const effectiveWidth = clamp(widthNorm * 0.68 + bandW * 0.32, 0.03, 2.0);

          // Harmonic radial modulation (deterministic breathing)
          const pulse =
            0.78 +
            0.22 * Math.sin(t * pt.speed * 1.4 + pt.phase) +
            0.12 * Math.cos(t * 2.2 - pt.angleSeed * 3);

          const baseR = pt.baseRadius * pulse * reveal;

          // Stereo Mid (vertical Y) vs Side (horizontal X) dispersion
          // Narrow -> tall tight vertical column; Centered -> balanced sunburst; Wide -> expansive lateral lobes
          const rawSide = Math.sin(pt.angleSeed + t * 0.18 * pt.speed) * effectiveWidth * 0.56;
          const rawMid =
            Math.cos(pt.angleSeed * 1.0 + Math.sin(t * 0.45 + pt.phase) * 0.35) *
            (0.86 - Math.max(0, effectiveWidth - 1.1) * 0.18);

          // 3D Z-depth driven by Space control
          const z =
            Math.sin(t * 0.65 * pt.speed + pt.phase + pt.depthSeed * 2.1) *
            (0.18 + spaceNorm * 0.82);

          // Subtle perspective foreshortening strictly bounded to keep geometry rock-solid
          const persp = 1 / (1.18 - z * 0.28);

          // Apply Pan rotation in polar plane
          const rx = rawSide * baseR * persp;
          const ry = rawMid * baseR * persp;
          const rotX = rx * cosPan + ry * sinPan;
          const rotY = -rx * sinPan + ry * cosPan;

          // Clamp strictly within 93% of circular bezel radius
          const dist = Math.hypot(rotX, rotY);
          const maxNorm = 0.93;
          const scaleClamp = dist > maxNorm ? maxNorm / dist : 1;

          const px = cx + rotX * scaleClamp * radius;
          const py = cy - rotY * scaleClamp * radius;

          const depthNorm = clamp((z + 1) * 0.5, 0, 1); // 0 = far, 1 = near
          const alpha = (0.18 + depthNorm * 0.68) * reveal;

          // Draw subtle cyan harmonic starburst ray for selected ray tips
          if (pt.isRayTip) {
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(px, py);
            ctx.strokeStyle =
              pt.bandIndex === 0
                ? `rgba(250, 205, 104, ${(alpha * 0.24).toFixed(3)})`
                : `rgba(0, 200, 216, ${(alpha * 0.34).toFixed(3)})`;
            ctx.stroke();
          }

          // Draw 3D particle dot (inner low-band core gets subtle gold warmth; mid/high bands luminous cyan)
          const dotRadius = pt.size * (0.65 + depthNorm * 0.62);
          ctx.beginPath();
          ctx.arc(px, py, dotRadius, 0, Math.PI * 2);
          if (pt.bandIndex === 0 && dist < 0.28) {
            ctx.fillStyle = goldSignal;
            ctx.globalAlpha = alpha * 0.72;
          } else if (dist > 0.72 && effectiveWidth > 1.35) {
            ctx.fillStyle = metallicAmber;
            ctx.globalAlpha = alpha * 0.78;
          } else {
            ctx.fillStyle = spectrumCyan;
            ctx.globalAlpha = alpha;
          }
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.restore();

        // Luminous center equilibrium core
        const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 0.24);
        coreGrad.addColorStop(0, `rgba(0, 200, 216, ${(0.36 * reveal).toFixed(3)})`);
        coreGrad.addColorStop(0.5, `rgba(250, 205, 104, ${(0.1 * reveal).toFixed(3)})`);
        coreGrad.addColorStop(1, 'rgba(0, 200, 216, 0)');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 0.24, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    resize();

    if (reducedMotion) {
      const redrawStatic = () => drawVectorscope(1.4);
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

    const startTime = performance.now();
    const stopLoop = createVisibilityRafLoop({
      element: canvas,
      rootMargin: '120px 0px',
      onFrame: (now) => {
        drawVectorscope((now - startTime) * 0.001);
      },
    });

    return () => {
      staticRedrawRef.current = null;
      stopLoop();
      window.removeEventListener('resize', onResize);
    };
  }, [reducedMotion]);

  // Redraw static vectorscope under reducedMotion when parameters change
  useEffect(() => {
    if (!reducedMotion) return;
    staticRedrawRef.current?.();
  }, [reducedMotion, activeParams, effectiveReveal.signalReveal]);

  // Correlation meter fill geometry (-1 .. 0 .. +1)
  const corrCenterPct = 50;
  const corrMarkerPct = clamp(((correlation + 1) / 2) * 100, 2, 98);
  const corrFillLeftPct = Math.min(corrCenterPct, corrMarkerPct);
  const corrFillWidthPct = Math.abs(corrMarkerPct - corrCenterPct);
  const isPhaseRisk = correlation < 0.05;

  return (
    <div
      className={`stereo-console-shell rounded-[var(--radius-lg)] archon-surface-elevated border border-[var(--border-metallic)] overflow-hidden shadow-[var(--shadow-deep)] ${className}`.trim()}
    >
      {/* Top Plugin Module Header */}
      <div className="px-4 sm:px-6 py-4 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-4 bg-obsidian/70">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="w-[2px] h-5 bg-gold rounded-full" />
          <div className="flex items-baseline gap-3">
            <span className="font-display text-sm sm:text-base font-medium text-ink-primary tracking-[0.04em] uppercase">
              Stereo Imaging
            </span>
            <span className="type-mono text-[10px] tracking-[0.16em] text-gold hidden sm:inline">
              04 · {STEREO_PRESETS[activeStateKey].label.toUpperCase()} FIELD
            </span>
          </div>
        </div>

        {/* Distinct Narrow / Centered / Wide State Selectors + Reset */}
        <div className="flex items-center gap-2.5">
          <div
            role="tablist"
            aria-label="Stereo field state presets"
            className="inline-flex items-center p-0.5 rounded-[var(--radius-sm)] bg-obsidian border border-[var(--border-subtle)]"
          >
            {PRESET_ORDER.map((presetKey) => {
              const active = activeStateKey === presetKey;
              return (
                <button
                  key={presetKey}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => applyPreset(presetKey)}
                  className={`px-3 py-1.5 min-h-[40px] rounded-[3px] text-xs font-medium transition-all cursor-pointer ${
                    active
                      ? 'bg-gold/15 text-gold border border-[var(--border-metallic-gold)] shadow-[var(--glow-gold-subtle)]'
                      : 'text-ink-secondary hover:text-ink-primary border border-transparent'
                  }`}
                >
                  {STEREO_PRESETS[presetKey].label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleReset}
            title="Reset Stereo Imaging controls"
            aria-label="Reset Stereo Imaging parameters to Centered"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-obsidian text-[11px] type-mono text-ink-secondary hover:text-gold hover:border-[var(--border-metallic-gold)] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>

      {/* 3-Column Symmetrical Hardware Layout matching ARCHON Stereo Imaging Screenshot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 bg-[var(--color-surface-deep)]">
        {/* Left Column: Primary Stereo Controls (Width, Pan, Space) */}
        <div className="stereo-controls-left lg:col-span-3 p-5 border-b lg:border-b-0 lg:border-r border-[var(--border-hairline)] bg-obsidian/55 flex flex-col justify-between gap-6">
          <div className="space-y-1">
            <span className="type-mono text-[10px] tracking-[0.16em] text-gold uppercase">
              Global Stage
            </span>
            <p className="text-xs text-ink-secondary leading-relaxed">
              {STEREO_PRESETS[activeStateKey].description}
            </p>
          </div>

          <div className="grid grid-cols-3 lg:grid-cols-1 gap-3 sm:gap-5">
            <RotaryKnob
              label="Width"
              normalizedValue={activeParams.width / 200}
              displayValue={formatWidth(activeParams.width)}
              defaultNormalized={DEFAULT_STEREO_PARAMS.width / 200}
              onInteractStart={notifyInteract}
              onChangeNormalized={(n) => updateParam('width', Math.round(n * 200))}
            />

            <RotaryKnob
              label="Pan"
              normalizedValue={(activeParams.pan + 50) / 100}
              displayValue={formatPan(activeParams.pan)}
              bipolar
              defaultNormalized={0.5}
              onInteractStart={notifyInteract}
              onChangeNormalized={(n) => updateParam('pan', Math.round(n * 100 - 50))}
            />

            <RotaryKnob
              label="Space"
              normalizedValue={activeParams.space / 100}
              displayValue={formatWidth(activeParams.space)}
              defaultNormalized={DEFAULT_STEREO_PARAMS.space / 100}
              onInteractStart={notifyInteract}
              onChangeNormalized={(n) => updateParam('space', Math.round(n * 100))}
            />
          </div>
        </div>

        {/* Center Column: Geometrically Locked 3D Vectorscope + Phase Correlation Meter */}
        <div className="lg:col-span-5 p-5 sm:p-6 flex flex-col items-center justify-between gap-5">
          {/* Strictly 1:1 Bounded Circular Vectorscope Container */}
          <div className="relative w-full max-w-[248px] sm:max-w-[310px] lg:max-w-[360px] aspect-square mx-auto overflow-hidden">
            <canvas
              ref={canvasRef}
              role="img"
              aria-label={`Three-dimensional stereo vectorscope showing ${STEREO_PRESETS[activeStateKey].label} state at ${formatWidth(activeParams.width)} width, pan ${formatPan(activeParams.pan)}, space ${formatWidth(activeParams.space)}`}
              className="w-full h-full block"
            />
          </div>

          {/* Phase Correlation Meter (-1 to +1) matching ARCHON Screenshot */}
          <div className="stereo-correlation-panel w-full max-w-[380px] rounded-[var(--radius-md)] bg-obsidian border border-[var(--border-hairline)] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] type-mono">
              <span className="text-ink-secondary uppercase tracking-[0.14em]">
                Phase Correlation
              </span>
              <span
                className={`font-semibold ${
                  isPhaseRisk ? 'text-signal-alert' : 'text-cyan-signal'
                }`}
              >
                {formatCorrelation(correlation)}
              </span>
            </div>

            {/* Segmented Horizontal Correlation Bar */}
            <div className="relative h-3.5 rounded-[2px] bg-[var(--color-surface-deep)] border border-[var(--border-subtle)] overflow-hidden">
              {/* Center Zero Axis */}
              <div
                aria-hidden="true"
                className="absolute inset-y-0 left-1/2 w-[1px] bg-ink-primary/25 z-10"
              />

              {/* Dynamic Fill from 0 toward +1 (Cyan) or -1 (Amber/Alert) */}
              <div
                className="absolute inset-y-[1px] transition-all duration-150 ease-out"
                style={{
                  left: `${corrFillLeftPct.toFixed(1)}%`,
                  width: `${corrFillWidthPct.toFixed(1)}%`,
                  background: isPhaseRisk
                    ? 'linear-gradient(90deg, rgba(232,92,74,0.88), rgba(217,164,65,0.85))'
                    : 'linear-gradient(90deg, rgba(0,200,216,0.45), rgba(0,200,216,0.95))',
                }}
              />

              {/* Subtle Segmented Meter Grooves */}
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(to right, transparent 0px, transparent 6px, rgba(9,9,9,0.55) 6px, rgba(9,9,9,0.55) 8px)',
                }}
              />

              {/* Gold Indicator Cursor */}
              <div
                aria-hidden="true"
                className="absolute inset-y-0 w-[3px] bg-gold z-20 transition-[left] duration-150 ease-out"
                style={{ left: `calc(${corrMarkerPct.toFixed(1)}% - 1.5px)` }}
              />
            </div>

            <div className="flex items-center justify-between text-[9.5px] type-mono text-ink-secondary">
              <span>−1</span>
              <span>−0.5</span>
              <span>0</span>
              <span>+0.5</span>
              <span className="text-ink-primary">+1</span>
            </div>
          </div>
        </div>

        {/* Right Column: Four Multi-Band Stereo Width Controls */}
        <div className="stereo-controls-right lg:col-span-4 p-5 border-t lg:border-t-0 lg:border-l border-[var(--border-hairline)] bg-obsidian/55 flex flex-col justify-between gap-5">
          <div className="space-y-1">
            <span className="type-mono text-[10px] tracking-[0.16em] text-cyan-signal uppercase">
              Four-Band Width Matrix
            </span>
            <p className="text-xs text-ink-secondary leading-relaxed">
              Shape stereo width independently from the focused low-end core through the outer
              high-frequency field.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {STEREO_BAND_LABELS.map((band) => {
              const val = activeParams.bands[band.index];
              return (
                <div
                  key={band.name}
                  className="rounded-[var(--radius-md)] bg-obsidian border border-[var(--border-hairline)] p-3 flex flex-col items-center gap-2"
                >
                  <div className="w-full flex items-center justify-between text-[10px] type-mono">
                    <span className="text-ink-primary">{band.name}</span>
                    <span className="text-amber">{band.range}</span>
                  </div>
                  <RotaryKnob
                    label="Width"
                    normalizedValue={val / 200}
                    displayValue={formatWidth(val)}
                    defaultNormalized={DEFAULT_STEREO_PARAMS.bands[band.index] / 200}
                    onInteractStart={notifyInteract}
                    onChangeNormalized={(n) => updateBand(band.index, Math.round(n * 200))}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Status Rail & Honest Illustrative Disclosure */}
      <div className="px-4 sm:px-6 py-2.5 border-t border-[var(--border-hairline)] bg-[var(--color-surface-deep)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] type-mono">
        <div className="flex items-center gap-2 text-ink-secondary">
          <span>Field State:</span>
          <span className="text-gold">{STEREO_PRESETS[activeStateKey].label}</span>
          <span aria-hidden="true" className="text-ink-primary/20">·</span>
          <span>
            Pan <span className="text-ink-primary">{formatPan(activeParams.pan)}</span>
          </span>
          <span aria-hidden="true" className="text-ink-primary/20">·</span>
          <span>
            Space <span className="text-cyan-signal">{formatWidth(activeParams.space)}</span>
          </span>
        </div>

        <span className="text-ink-secondary">
          Interactive web visualization — illustrative spatial geometry (does not process VST3 audio)
        </span>
      </div>
    </div>
  );
};
