import React from 'react';

interface WaveformVisualizerProps {
  className?: string;
}

export const WaveformVisualizer: React.FC<WaveformVisualizerProps> = ({ className = '' }) => {
  return (
    <svg
      viewBox="0 0 600 180"
      role="img"
      aria-label="Scrolling waveform history and limiter gain reduction overlay scaffold"
      className={`w-full h-auto ${className}`.trim()}
    >
      <defs>
        <linearGradient id="archon-wave-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#00C8D8" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#00C8D8" stopOpacity="0.03" />
        </linearGradient>
      </defs>

      {[24, 62, 100, 138].map((y) => (
        <line key={y} x1="16" y1={y} x2="560" y2={y} stroke="rgba(242,240,233,0.06)" />
      ))}

      {/* Ceiling reference line */}
      <line x1="16" y1="34" x2="560" y2="34" stroke="#FACD68" strokeOpacity="0.55" strokeDasharray="4 4" />

      {/* Output Waveform History */}
      <path
        d="M16,158 L16,112 L54,84 L88,120 L132,52 L166,118 L210,44 L248,108 L294,40 L338,116 L382,58 L424,114 L468,46 L516,102 L560,64 L560,158 Z"
        fill="url(#archon-wave-fill)"
      />
      <path
        d="M16,112 L54,84 L88,120 L132,52 L166,118 L210,44 L248,108 L294,40 L338,116 L382,58 L424,114 L468,46 L516,102 L560,64"
        fill="none"
        stroke="#00C8D8"
        strokeWidth="1.6"
      />

      {/* Gain Reduction Trace descending from 0 dB */}
      <path
        d="M16,24 L118,24 L132,48 L146,24 L196,24 L210,56 L224,24 L280,24 L294,62 L308,24 L454,24 L468,54 L484,24 L560,24"
        fill="none"
        stroke="#E85C4A"
        strokeWidth="1.75"
      />

      <g fontSize="9" fill="#7E7E7E" fontFamily="JetBrains Mono, monospace">
        <text x="568" y="28">0 dB</text>
        <text x="568" y="66">-12</text>
        <text x="568" y="104">-24</text>
        <text x="568" y="142">-48</text>
      </g>
    </svg>
  );
};
