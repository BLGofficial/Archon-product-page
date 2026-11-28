import React from 'react';

interface SpectrumVisualizerProps {
  className?: string;
}

export const SpectrumVisualizer: React.FC<SpectrumVisualizerProps> = ({ className = '' }) => {
  return (
    <svg
      viewBox="0 0 600 180"
      role="img"
      aria-label="Frequency spectrum analyzer preview from 20 Hz to 20 kHz"
      className={`w-full h-auto ${className}`.trim()}
    >
      <defs>
        <linearGradient id="archon-spec-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#00C8D8" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#00C8D8" stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {[36, 72, 108, 144].map((y) => (
        <line key={y} x1="24" y1={y} x2="584" y2={y} stroke="rgba(242,240,233,0.06)" strokeWidth="1" />
      ))}
      {[24, 118, 212, 306, 400, 494, 584].map((x) => (
        <line key={x} x1={x} y1="16" x2={x} y2="156" stroke="rgba(242,240,233,0.06)" strokeWidth="1" />
      ))}

      <path
        d="M24,156 L24,128 C58,118 82,76 126,68 C168,60 198,88 248,96 C302,104 352,116 420,126 C482,135 538,142 584,148 L584,156 Z"
        fill="url(#archon-spec-fill)"
      />
      <path
        d="M24,128 C58,118 82,76 126,68 C168,60 198,88 248,96 C302,104 352,116 420,126 C482,135 538,142 584,148"
        fill="none"
        stroke="#00C8D8"
        strokeWidth="1.6"
      />

      <g fontSize="9" fill="#7E7E7E" fontFamily="JetBrains Mono, monospace">
        <text x="24" y="172">20</text>
        <text x="118" y="172" textAnchor="middle">100</text>
        <text x="212" y="172" textAnchor="middle">500</text>
        <text x="306" y="172" textAnchor="middle">1k</text>
        <text x="400" y="172" textAnchor="middle">5k</text>
        <text x="494" y="172" textAnchor="middle">10k</text>
        <text x="584" y="172" textAnchor="end">20k Hz</text>
      </g>
    </svg>
  );
};
