import React from 'react';

interface ContainerProps {
  children: React.ReactNode;
  className?: string;
  size?: 'default' | 'narrow' | 'wide';
}

const MAX_WIDTH_STYLE: Record<NonNullable<ContainerProps['size']>, string> = {
  narrow: 'max-w-[var(--container-narrow)]',
  default: 'max-w-[var(--container-max)]',
  wide: 'max-w-[var(--container-wide)]',
};

export const Container: React.FC<ContainerProps> = ({
  children,
  className = '',
  size = 'default',
}) => {
  return (
    <div className={`archon-container ${MAX_WIDTH_STYLE[size]} ${className}`.trim()}>
      {children}
    </div>
  );
};
