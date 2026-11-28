import React from 'react';

export type ButtonVariant = 'primary' | 'gold-outline' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

const VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary:
    'archon-gold-fill text-obsidian font-semibold shadow-[var(--glow-gold-subtle)] hover:brightness-110 active:scale-[0.985]',
  'gold-outline':
    'bg-transparent text-gold font-medium border border-[var(--border-metallic-gold)] hover:bg-[var(--tint-gold-subtle)] hover:border-[var(--border-metallic-gold-strong)] hover:shadow-[var(--glow-gold-subtle)] active:scale-[0.985]',
  secondary:
    'bg-elevated text-ink-primary font-medium border border-[var(--border-metallic)] hover:border-[var(--border-metallic-gold)] hover:text-gold active:scale-[0.985]',
  ghost:
    'bg-transparent text-ink-primary/85 font-medium hover:text-gold hover:bg-white/[0.04]',
};

const SIZE_STYLES: Record<ButtonSize, string> = {
  sm: 'px-4 py-2 text-xs min-h-[38px]',
  md: 'px-6 py-2.5 text-sm min-h-[44px]',
  lg: 'px-7 py-3.5 text-sm min-h-[48px]',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  type = 'button',
  className = '',
  children,
  ...rest
}) => {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-[var(--radius-sm)] tracking-wide whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
        VARIANT_STYLES[variant]
      } ${SIZE_STYLES[size]} ${fullWidth ? 'w-full' : ''} ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
};
