import React, { forwardRef } from 'react';
import { SectionId } from '../../app/routes';
import { Container } from './Container';

export interface SectionWrapperProps {
  id: SectionId;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  spacing?: 'none' | 'sm' | 'md' | 'lg';
  tone?: 'obsidian' | 'deep' | 'grid';
  bordered?: boolean;
  fullBleed?: boolean;
  containerSize?: 'default' | 'narrow' | 'wide';
  className?: string;
  children: React.ReactNode;
}

const SPACING_MAP: Record<NonNullable<SectionWrapperProps['spacing']>, string> = {
  none: '',
  sm: 'section-pad-sm',
  md: 'section-pad-md',
  lg: 'section-pad-lg',
};

const TONE_MAP: Record<NonNullable<SectionWrapperProps['tone']>, string> = {
  obsidian: 'archon-canvas',
  deep: 'bg-[var(--color-obsidian-soft)]',
  grid: 'bg-obsidian archon-grid-surface',
};

export const SectionWrapper = forwardRef<HTMLElement, SectionWrapperProps>(
  (
    {
      id,
      ariaLabel,
      ariaLabelledBy,
      spacing = 'md',
      tone = 'obsidian',
      bordered = true,
      fullBleed = false,
      containerSize = 'default',
      className = '',
      children,
    },
    ref
  ) => {
    return (
      <section
        ref={ref}
        id={id}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        className={`relative w-full ${TONE_MAP[tone]} ${SPACING_MAP[spacing]} ${
          bordered ? 'border-t border-[var(--border-hairline)]' : ''
        } ${className}`.trim()}
      >
        {fullBleed ? children : <Container size={containerSize}>{children}</Container>}
      </section>
    );
  }
);

SectionWrapper.displayName = 'SectionWrapper';
