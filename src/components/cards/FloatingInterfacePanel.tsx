import React from 'react';

interface FloatingInterfacePanelProps {
  title: string;
  readout?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}

/**
 * Floating hardware-inspired dark glass interface container with top specular gold hairline.
 */
export const FloatingInterfacePanel: React.FC<FloatingInterfacePanelProps> = ({
  title,
  readout,
  footer,
  children,
  className = '',
  bodyClassName = '',
}) => {
  return (
    <div
      className={`archon-surface-floating rounded-[var(--radius-lg)] overflow-hidden flex flex-col ${className}`.trim()}
    >
      <div className="px-5 sm:px-6 py-3.5 border-b border-[var(--border-hairline)] bg-[var(--surface-glass-panel)] flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-[2px] h-3.5 bg-gold shrink-0" aria-hidden="true" />
          <span className="text-xs font-medium tracking-wide text-ink-primary truncate">
            {title}
          </span>
        </div>
        {readout && (
          <span className="type-mono text-[11px] text-cyan-signal whitespace-nowrap shrink-0">
            {readout}
          </span>
        )}
      </div>

      <div className={`flex-1 ${bodyClassName}`.trim()}>{children}</div>

      {footer && (
        <div className="px-5 sm:px-6 py-3 border-t border-[var(--border-hairline)] bg-[var(--surface-recessed-panel)] text-xs text-ink-secondary">
          {footer}
        </div>
      )}
    </div>
  );
};
