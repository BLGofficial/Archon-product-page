import React from 'react';

export type SurfaceLevel = 'elevated' | 'recessed' | 'glass' | 'floating';

interface SurfaceCardProps {
  children: React.ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  surface?: SurfaceLevel;
  illuminated?: boolean;
}

const PADDING_MAP: Record<NonNullable<SurfaceCardProps['padding']>, string> = {
  none: '',
  sm: 'p-4 sm:p-5',
  md: 'p-6 sm:p-8',
  lg: 'p-7 sm:p-10',
};

const SURFACE_MAP: Record<SurfaceLevel, string> = {
  elevated: 'archon-surface-elevated',
  recessed: 'archon-surface-recessed',
  glass: 'archon-surface-glass',
  floating: 'archon-surface-floating',
};

export const SurfaceCard: React.FC<SurfaceCardProps> = ({
  children,
  className = '',
  padding = 'md',
  surface = 'elevated',
  illuminated = false,
}) => {
  return (
    <div
      className={`rounded-[var(--radius-md)] ${SURFACE_MAP[surface]} ${
        illuminated ? 'archon-gold-illuminated' : ''
      } ${PADDING_MAP[padding]} ${className}`.trim()}
    >
      {children}
    </div>
  );
};
