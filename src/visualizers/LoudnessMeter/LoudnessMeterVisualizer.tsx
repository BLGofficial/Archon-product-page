import React from 'react';
import { PRODUCT_INFO } from '../../config/product';
import { SurfaceCard } from '../../components/cards/SurfaceCard';

interface LoudnessMeterVisualizerProps {
  className?: string;
}

export const LoudnessMeterVisualizer: React.FC<LoudnessMeterVisualizerProps> = ({
  className = '',
}) => {
  return (
    <SurfaceCard surface="recessed" padding="sm" className={`space-y-4 ${className}`.trim()}>
      <div className="grid grid-cols-2 gap-4">
        {[
          { label: 'INPUT', fill: '68%' },
          { label: 'OUTPUT', fill: '76%' },
        ].map((col) => (
          <div key={col.label} className="space-y-2">
            <div className="flex items-center justify-between text-[10px] type-mono text-ink-secondary">
              <span>{col.label}</span>
              <span>L / R</span>
            </div>
            <div className="h-2.5 rounded-[3px] bg-obsidian border border-[var(--border-hairline)] overflow-hidden p-[2px]">
              <div
                className="h-full rounded-[1px] bg-gradient-to-r from-cyan-signal via-cyan-signal to-gold"
                style={{ width: col.fill }}
              />
            </div>
          </div>
        ))}
      </div>

      <dl className="pt-3 border-t border-[var(--border-hairline)] space-y-2 text-xs">
        {PRODUCT_INFO.meteringReadouts.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-4">
            <dt className="text-ink-secondary">{row.label}</dt>
            <dd className="type-mono text-gold font-medium">{row.example}</dd>
          </div>
        ))}
      </dl>
    </SurfaceCard>
  );
};
