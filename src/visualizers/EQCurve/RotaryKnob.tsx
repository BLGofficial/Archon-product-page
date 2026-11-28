import React, { useId, useRef } from 'react';
import { clamp } from './eqMath';

interface RotaryKnobProps {
  label: string;
  /** Normalized value from 0 to 1 */
  normalizedValue: number;
  /** Display text shown in tabular readout box (e.g. "3.20 kHz", "−1.5 dB", "1.20") */
  displayValue: string;
  /** Whether center (0.5) represents neutral (e.g. Gain) for bipolar arc rendering */
  bipolar?: boolean;
  /** Default normalized value for double-click reset */
  defaultNormalized?: number;
  onChangeNormalized: (nextNorm: number) => void;
  onInteractStart?: () => void;
}

const START_ANGLE = -135;
const SWEEP_ANGLE = 270;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = Math.abs(endAngle - startAngle) <= 180 ? '0' : '1';
  const sweepFlag = endAngle >= startAngle ? '0' : '1';
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} ${sweepFlag} ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

/**
 * Brushed-obsidian rotary hardware control modeled after ARCHON's EQ control deck.
 * Supports vertical pointer drag, double-click reset, and keyboard Arrow navigation.
 */
export const RotaryKnob: React.FC<RotaryKnobProps> = ({
  label,
  normalizedValue,
  displayValue,
  bipolar = false,
  defaultNormalized = 0.5,
  onChangeNormalized,
  onInteractStart,
}) => {
  const uid = useId().replace(/:/g, '');
  const knobGradId = `archon-knob-body-${uid}`;
  const dragStartYRef = useRef<number>(0);
  const dragStartValRef = useRef<number>(normalizedValue);

  const norm = clamp(normalizedValue, 0, 1);
  const angle = START_ANGLE + norm * SWEEP_ANGLE;
  const centerAngle = 0;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    onInteractStart?.();
    dragStartYRef.current = e.clientY;
    dragStartValRef.current = norm;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const dy = dragStartYRef.current - e.clientY;
    const sensitivity = e.shiftKey ? 320 : 150;
    const next = clamp(dragStartValRef.current + dy / sensitivity, 0, 1);
    onChangeNormalized(next);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 0.01 : 0.04;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
      e.preventDefault();
      onInteractStart?.();
      onChangeNormalized(clamp(norm + step, 0, 1));
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
      e.preventDefault();
      onInteractStart?.();
      onChangeNormalized(clamp(norm - step, 0, 1));
    } else if (e.key === 'Home') {
      e.preventDefault();
      onInteractStart?.();
      onChangeNormalized(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      onInteractStart?.();
      onChangeNormalized(1);
    }
  };

  const trackPath = describeArc(32, 32, 26, START_ANGLE, START_ANGLE + SWEEP_ANGLE);
  const activeStart = bipolar ? Math.min(centerAngle, angle) : START_ANGLE;
  const activeEnd = bipolar ? Math.max(centerAngle, angle) : angle;
  const showActiveArc = Math.abs(activeEnd - activeStart) > 0.8;
  const activePath = showActiveArc ? describeArc(32, 32, 26, activeStart, activeEnd) : '';

  return (
    <div className="flex items-center gap-3.5 select-none">
      <div className="flex flex-col items-center gap-1.5">
        <span className="text-[11px] font-medium text-ink-secondary tracking-[0.04em]">
          {label}
        </span>

        <div
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(norm * 100)}
          aria-valuetext={displayValue}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onDoubleClick={() => {
            onInteractStart?.();
            onChangeNormalized(defaultNormalized);
          }}
          onKeyDown={handleKeyDown}
          title={`Drag vertically or use arrow keys to adjust ${label} (double-click to reset)`}
          className="relative w-14 h-14 cursor-ns-resize touch-none rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          <svg viewBox="0 0 64 64" className="w-full h-full block overflow-visible">
            <defs>
              <radialGradient id={knobGradId} cx="38%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#2A2A2E" />
                <stop offset="65%" stopColor="#141416" />
                <stop offset="100%" stopColor="#090909" />
              </radialGradient>
            </defs>

            {/* Recessed arc track */}
            <path
              d={trackPath}
              fill="none"
              stroke="rgba(242,240,233,0.12)"
              strokeWidth="2.4"
              strokeLinecap="round"
            />

            {/* Gold active parameter arc */}
            {showActiveArc && (
              <path
                d={activePath}
                fill="none"
                stroke="#FACD68"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            )}

            {/* Brushed dark hardware dial cap */}
            <circle
              cx="32"
              cy="32"
              r="19.5"
              fill={`url(#${knobGradId})`}
              stroke="rgba(242,240,233,0.16)"
              strokeWidth="1"
            />
            <circle
              cx="32"
              cy="32"
              r="16.5"
              fill="none"
              stroke="rgba(250,205,104,0.1)"
              strokeWidth="0.75"
            />

            {/* Gold indicator pointer */}
            <g transform={`rotate(${angle.toFixed(1)} 32 32)`}>
              <line
                x1="32"
                y1="15.5"
                x2="32"
                y2="23"
                stroke="#FACD68"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </g>
          </svg>
        </div>
      </div>

      {/* Precision Tabular Readout Pill matching ARCHON interface */}
      <div className="min-w-[82px] px-2.5 py-1.5 rounded-[var(--radius-sm)] bg-obsidian border border-[var(--border-subtle)] text-center type-mono text-xs text-ink-primary">
        {displayValue}
      </div>
    </div>
  );
};
