import React from 'react';

interface SectionIndicatorProps {
  index: string;
  label: string;
  total?: string;
  className?: string;
}

/**
 * Minimal architectural section indicator with tabular chapter index and metallic hairline rule.
 */
export const SectionIndicator: React.FC<SectionIndicatorProps> = ({
  index,
  label,
  total = '11',
  className = '',
}) => {
  return (
    <div className={`flex items-center gap-4 ${className}`.trim()}>
      <div className="flex items-center gap-2.5 shrink-0">
        <span className="type-mono text-xs text-gold font-medium">
          {index}
        </span>
        <span className="type-mono text-[11px] text-ink-secondary/60" aria-hidden="true">
          / {total}
        </span>
        <span className="text-ink-secondary/40" aria-hidden="true">·</span>
        <span className="text-xs font-medium tracking-[0.16em] text-amber">
          {label}
        </span>
      </div>
      <div className="archon-hairline-subtle flex-1 max-w-[180px]" aria-hidden="true" />
    </div>
  );
};
