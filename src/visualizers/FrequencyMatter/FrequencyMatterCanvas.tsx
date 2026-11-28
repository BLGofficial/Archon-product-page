import React, { RefObject, useEffect, useRef } from 'react';
import { DESIGN_TOKENS } from '../../config/design-tokens';
import { createVisibilityRafLoop } from '../../utils/rafVisibilityLoop';

interface FrequencyMatterCanvasProps {
  /** Scroll-driven progress ref (0 = raw signal, 0.5 = organized structure, 1 = five dimensions) */
  progressRef: RefObject<number>;
  /** Renders a single calibrated static frame with zero animation loop */
  reducedMotion?: boolean;
  /** Static poster progress point when reducedMotion is enabled */
  staticProgress?: number;
  className?: string;
}

/**
 * Engineered HTML5 Canvas frequency visualization for "Sound Becomes Matter".
 * Transforms drifting cyan/gold acoustic waveforms into an organized five-zone sonic structure
 * synchronized directly to ScrollTrigger progress without React re-renders.
 */
export const FrequencyMatterCanvas: React.FC<FrequencyMatterCanvasProps> = ({
  progressRef,
  reducedMotion = false,
  staticProgress = 0.58,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const {
      goldSignal: gold,
      metallicAmber: amber,
      spectrumCyan: cyanSignal,
    } = DESIGN_TOKENS.colors;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let isVisible = true;
    let smoothedProgress = reducedMotion ? staticProgress : (progressRef.current ?? 0);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (timeSec: number, p: number) => {
      ctx.clearRect(0, 0, width, height);

      const centerY = height * 0.52;
      const samples = width < 640 ? 96 : 168;

      // Organization factor: 0 = organic raw signal -> 1 = structured architectural harmonics
      const structure = Math.min(1, Math.max(0, p * 1.15));
      // Five-dimension convergence factor in final third
      const convergence = Math.min(1, Math.max(0, (p - 0.58) / 0.42));

      // Subtle architectural frequency calibration grid lines
      ctx.save();
      const gridAlpha = 0.04 + structure * 0.07;
      ctx.strokeStyle = `rgba(242, 240, 233, ${gridAlpha.toFixed(3)})`;
      ctx.lineWidth = 1;

      // 5 vertical sonic dimension zones emerge as structure builds
      const zoneCount = 5;
      const marginX = width * 0.08;
      const usableW = width - marginX * 2;
      for (let z = 0; z <= zoneCount; z++) {
        const x = marginX + (usableW / zoneCount) * z;
        ctx.beginPath();
        ctx.moveTo(x, height * (0.22 - convergence * 0.06));
        ctx.lineTo(x, height * (0.82 + convergence * 0.06));
        ctx.stroke();
      }

      // Horizontal zero-crossing reference axis
      ctx.strokeStyle = `rgba(250, 205, 104, ${(0.07 + structure * 0.1).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(0, centerY);
      ctx.lineTo(width, centerY);
      ctx.stroke();
      ctx.restore();

      // Vertical frequency matter bars (subtle cyan-to-gold harmonic columns)
      const barCount = width < 640 ? 45 : 75;
      const barSpan = usableW / barCount;
      for (let i = 0; i < barCount; i++) {
        const norm = i / (barCount - 1);
        const x = marginX + i * barSpan;

        // Window envelope so outer edges taper gracefully
        const edgeEnv = Math.sin(norm * Math.PI);

        // Five-zone harmonic resonance peaks when converging into the 5 modules
        const fivePeak = Math.pow(Math.abs(Math.sin(norm * Math.PI * 5)), 1.6);
        const rawWave =
          0.5 +
          0.32 * Math.sin(norm * 14 + timeSec * 0.75 + p * 7.5) +
          0.18 * Math.cos(norm * 29 - timeSec * 0.52 + p * 4.2);

        const blendedAmp = rawWave * (1 - convergence * 0.55) + fivePeak * (0.45 + convergence * 0.55);
        const barH = Math.max(4, blendedAmp * edgeEnv * height * (0.17 + structure * 0.08));

        const isGoldBand = i % 5 === 0 || (convergence > 0.35 && fivePeak > 0.72);
        const alpha = (0.09 + blendedAmp * 0.17) * (0.55 + structure * 0.45);
        ctx.fillStyle = isGoldBand
          ? `rgba(250, 205, 104, ${(alpha * 0.95).toFixed(3)})`
          : `rgba(0, 200, 216, ${(alpha * 0.85).toFixed(3)})`;

        ctx.fillRect(x - 0.75, centerY - barH * 0.5, 1.5, barH);
      }

      // Multi-layered traveling frequency ribbons across composition
      const ribbons = [
        {
          color: cyanSignal,
          alpha: 0.42 - convergence * 0.1,
          freq: 2.8,
          amp: height * 0.145,
          phase: 0,
          speed: 0.55,
          width: 1.4,
          yOffset: -height * 0.025,
        },
        {
          color: cyanSignal,
          alpha: 0.22,
          freq: 4.6,
          amp: height * 0.11,
          phase: 1.9,
          speed: -0.38,
          width: 1.0,
          yOffset: height * 0.03,
        },
        {
          color: amber,
          alpha: 0.34 + structure * 0.2,
          freq: 3.4,
          amp: height * 0.125,
          phase: 3.1,
          speed: 0.42,
          width: 1.3,
          yOffset: 0,
        },
        {
          color: gold,
          alpha: 0.48 + structure * 0.26,
          freq: 5.0,
          amp: height * 0.085,
          phase: 0.7,
          speed: 0.3,
          width: 1.8,
          yOffset: 0,
        },
      ];

      ribbons.forEach((ribbon, rIdx) => {
        ctx.save();
        ctx.strokeStyle = ribbon.color;
        ctx.globalAlpha = ribbon.alpha;
        ctx.lineWidth = ribbon.width;
        ctx.beginPath();

        // Lateral motion across the composition tied directly to scroll progress
        const lateralShift = p * (rIdx % 2 === 0 ? 5.2 : -4.4);

        for (let s = 0; s <= samples; s++) {
          const norm = s / samples;
          const x = norm * width;
          const env = Math.pow(Math.sin(norm * Math.PI), 0.75);

          // Transition from complex chaotic signal to clean standing harmonic waves
          const chaos =
            Math.sin(norm * Math.PI * ribbon.freq * 2.2 + timeSec * ribbon.speed + ribbon.phase + lateralShift) *
              0.55 +
            Math.sin(norm * Math.PI * 11.4 - timeSec * 0.6 + p * 6.0) * 0.45 * (1 - structure * 0.72);

          const ordered = Math.sin(norm * Math.PI * 5 + ribbon.phase * 0.25 + p * 3.14);
          const waveY = (chaos * (1 - convergence * 0.65) + ordered * convergence * 0.85) * ribbon.amp * env;

          const y = centerY + ribbon.yOffset * (1 - convergence * 0.7) + waveY;
          if (s === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
        ctx.restore();
      });

      // Five calibrated gold node anchors emerge at the center of each dimension zone
      if (convergence > 0.05) {
        ctx.save();
        for (let z = 0; z < zoneCount; z++) {
          const cx = marginX + (usableW / zoneCount) * (z + 0.5);
          const radius = 2.5 + convergence * 2.5;

          ctx.beginPath();
          ctx.arc(cx, centerY, radius + 5, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(250, 205, 104, ${(convergence * 0.14).toFixed(3)})`;
          ctx.fill();

          ctx.beginPath();
          ctx.arc(cx, centerY, radius, 0, Math.PI * 2);
          ctx.fillStyle = gold;
          ctx.globalAlpha = convergence * 0.85;
          ctx.fill();
        }
        ctx.restore();
      }
    };

    resize();

    if (reducedMotion) {
      drawFrame(0, staticProgress);
      const onResizeStatic = () => {
        resize();
        drawFrame(0, staticProgress);
      };
      window.addEventListener('resize', onResizeStatic);
      return () => {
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
        const target = Math.max(0, Math.min(1, progressRef.current ?? 0));
        smoothedProgress += (target - smoothedProgress) * 0.12;
        drawFrame((now - startTime) * 0.001, smoothedProgress);
      },
    });

    return () => {
      stopLoop();
      window.removeEventListener('resize', onResize);
    };
  }, [progressRef, reducedMotion, staticProgress]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`block w-full h-full pointer-events-none ${className}`.trim()}
    />
  );
};
