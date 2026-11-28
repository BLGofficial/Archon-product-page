import React from 'react';
import { SurfaceCard } from './SurfaceCard';

export interface TechnicalSpecItem {
  readonly label: string;
  readonly value: string;
  readonly accent?: 'default' | 'gold' | 'cyan';
}

interface TechnicalSpecCardProps {
  title: string;
  meta?: string;
  items?: readonly TechnicalSpecItem[];
  controls?: readonly string[];
  modes?: readonly string[];
  footerNote?: string;
  className?: string;
}

/**
 * Engineered technical specification card with Inter tabular numerals and subtle metallic hairlines.
 */
export const TechnicalSpecCard: React.FC<TechnicalSpecCardProps> = ({
  title,
  meta,
  items,
  controls,
  modes,
  footerNote,
  className = '',
}) => {
  return (
    <SurfaceCard surface="recessed" padding="md" className={`space-y-5 ${className}`.trim()}>
      <div className="flex items-baseline justify-between gap-4 pb-3.5 border-b border-[var(--border-hairline)]">
        <h3 className="text-xs font-semibold tracking-[0.14em] text-ink-primary">
          {title}
        </h3>
        {meta && <span className="type-mono text-[11px] text-amber shrink-0">{meta}</span>}
      </div>

      {modes && modes.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] tracking-[0.12em] text-ink-secondary">Operating Modes</p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium text-ink-primary">
            {modes.map((mode, idx) => (
              <React.Fragment key={mode}>
                {idx > 0 && (
                  <span aria-hidden="true" className="text-ink-secondary/35">/</span>
                )}
                <span className={idx === 0 ? 'text-gold' : ''}>{mode}</span>
              </React.Fragment>
            ))}
          </div>
        </div>
      )}

      {controls && controls.length > 0 && (
        <div className={modes ? 'pt-4 border-t border-[var(--border-hairline)] space-y-2.5' : 'space-y-2.5'}>
          <p className="text-[11px] tracking-[0.12em] text-ink-secondary">Observed Controls</p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-5 type-tech">
            {controls.map((control) => (
              <li key={control} className="flex items-center gap-2.5">
                <span className="w-2 h-[1px] bg-amber shrink-0" aria-hidden="true" />
                <span>{control}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {items && items.length > 0 && (
        <dl className="divide-y divide-[var(--border-hairline)]">
          {items.map((item) => (
            <div
              key={item.label}
              className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-6"
            >
              <dt className="text-xs text-ink-secondary shrink-0">{item.label}</dt>
              <dd
                className={`type-tech sm:text-right ${
                  item.accent === 'gold'
                    ? 'text-gold font-medium'
                    : item.accent === 'cyan'
                      ? 'text-cyan-signal'
                      : 'text-ink-primary'
                }`}
              >
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {footerNote && (
        <p className="pt-3.5 border-t border-[var(--border-hairline)] text-xs text-ink-secondary leading-relaxed">
          {footerNote}
        </p>
      )}
    </SurfaceCard>
  );
};
