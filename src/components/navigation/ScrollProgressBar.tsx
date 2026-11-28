import React, { useEffect, useRef } from 'react';
import { archonMotionEngine } from '../../animations/engine';

/**
 * Minimal metallic gold page scroll progress indicator.
 * Subscribes directly to ScrollProgressManager (zero duplicate scroll listeners)
 * and updates transform: scaleX directly on the DOM node with zero React renders.
 */
export const ScrollProgressBar: React.FC = () => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const fillRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let lastAriaPercent = -1;

    return archonMotionEngine.progress.subscribeGlobal((snapshot) => {
      const ratio = snapshot.progress;

      if (fillRef.current) {
        fillRef.current.style.transform = `scaleX(${ratio})`;
        fillRef.current.style.opacity = ratio > 0.002 ? '1' : '0';
      }

      const percent = Math.round(ratio * 100);
      if (trackRef.current && percent !== lastAriaPercent) {
        lastAriaPercent = percent;
        trackRef.current.setAttribute('aria-valuenow', String(percent));
      }
    });
  }, []);

  return (
    <div
      ref={trackRef}
      role="progressbar"
      aria-label="Page scroll progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-white/[0.04] overflow-hidden"
    >
      <div
        ref={fillRef}
        className="h-full w-full origin-left bg-gradient-to-r from-amber via-gold to-[#FFE29A] shadow-[0_0_10px_rgba(250,205,104,0.45)] will-change-transform opacity-0 transition-opacity duration-200"
      />
    </div>
  );
};
