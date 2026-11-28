import React from 'react';

interface ModuleLabelProps {
  index: string;
  total?: string;
  name: string;
  subtitle?: string;
  className?: string;
}

/**
 * Engineered module identification label matching the ARCHON hardware nomenclature.
 * Uses unboxed typography with tabular indices and a precision gold vertical register.
 */
export const ModuleLabel: React.FC<ModuleLabelProps> = ({
  index,
  total = '05',
  name,
  subtitle,
  className = '',
}) => {
  return (
    <div className={`flex items-center gap-3.5 ${className}`.trim()}>
      <span
        className="w-[2px] h-8 bg-gradient-to-b from-gold via-amber to-transparent shrink-0"
        aria-hidden="true"
      />
      <div className="min-w-0">
        <div className="flex items-center gap-2 text-xs leading-none">
          <span className="type-mono text-gold font-medium">
            {index} / {total}
          </span>
          <span aria-hidden="true" className="text-ink-secondary/40">·</span>
          <span className="text-ink-secondary font-medium tracking-[0.14em] truncate">
            {name}
          </span>
        </div>
        {subtitle && (
          <p className="text-xs text-ink-secondary mt-1.5 leading-snug">{subtitle}</p>
        )}
      </div>
    </div>
  );
};
