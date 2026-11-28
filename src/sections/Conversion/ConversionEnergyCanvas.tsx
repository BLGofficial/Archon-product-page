import React, { useEffect, useRef } from 'react';
import { createVisibilityRafLoop } from '../../utils/rafVisibilityLoop';

interface ConversionEnergyCanvasProps {
  reducedMotion: boolean;
}

/**
 * Subtle, deterministic ambient harmonic filament layer for the final ARCHON conversion stage.
 * - Uses metallic gold and restrained cyan horizontal energy waveforms
 * - Automatically suspends animation outside the viewport via IntersectionObserver
 * - Renders a single static frame when prefers-reduced-motion is active
 */
export const ConversionEnergyCanvas: React.FC<ConversionEnergyCanvasProps> = ({
  reducedMotion,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let phase = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (t: number) => {
      ctx.clearRect(0, 0, width, height);

      // Soft obsidian-gold atmospheric horizon
      const centerGlow = ctx.createRadialGradient(
        width * 0.5,
        height * 0.42,
        10,
        width * 0.5,
        height * 0.42,
        Math.max(width, height) * 0.58
      );
      centerGlow.addColorStop(0, 'rgba(250, 205, 104, 0.085)');
      centerGlow.addColorStop(0.45, 'rgba(217, 164, 65, 0.032)');
      centerGlow.addColorStop(1, 'rgba(9, 9, 9, 0)');
      ctx.fillStyle = centerGlow;
      ctx.fillRect(0, 0, width, height);

      // Deterministic harmonic energy filaments
      const lines = [
        { amp: 14, freq: 0.0042, speed: 0.36, yRatio: 0.36, color: 'rgba(250, 205, 104, 0.16)', lw: 1.2 },
        { amp: 20, freq: 0.0031, speed: -0.28, yRatio: 0.44, color: 'rgba(217, 164, 65, 0.12)', lw: 1.0 },
        { amp: 11, freq: 0.0054, speed: 0.44, yRatio: 0.52, color: 'rgba(0, 200, 216, 0.09)', lw: 0.9 },
        { amp: 16, freq: 0.0026, speed: 0.22, yRatio: 0.62, color: 'rgba(250, 205, 104, 0.08)', lw: 0.85 },
      ];

      const step = width > 900 ? 12 : 16;

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const baseY = height * line.yRatio;
        ctx.beginPath();
        for (let x = 0; x <= width + step; x += step) {
          const edgeEnvelope = Math.sin((Math.min(x, width) / width) * Math.PI);
          const wave =
            Math.sin(x * line.freq + t * line.speed + i * 1.4) * line.amp +
            Math.cos(x * line.freq * 1.85 - t * line.speed * 0.65) * (line.amp * 0.35);
          const y = baseY + wave * edgeEnvelope;
          if (x === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.strokeStyle = line.color;
        ctx.lineWidth = line.lw;
        ctx.stroke();
      }
    };

    resize();
    drawFrame(0);

    const handleResize = () => {
      resize();
      if (reducedMotion) {
        drawFrame(0);
      }
    };
    window.addEventListener('resize', handleResize);

    let stopLoop: (() => void) | null = null;
    if (!reducedMotion) {
      let lastTime = performance.now();
      stopLoop = createVisibilityRafLoop({
        element: canvas,
        rootMargin: '120px 0px',
        threshold: 0.05,
        onVisibilityChange: (active) => {
          if (active) lastTime = performance.now();
        },
        onFrame: (now) => {
          const dt = Math.min((now - lastTime) / 1000, 0.05);
          lastTime = now;
          phase += dt;
          drawFrame(phase);
        },
      });
    }

    return () => {
      stopLoop?.();
      window.removeEventListener('resize', handleResize);
    };
  }, [reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full opacity-90"
    />
  );
};
