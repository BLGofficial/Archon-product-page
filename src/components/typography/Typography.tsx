import React from 'react';

interface HeadingProps {
  as?: 'h1' | 'h2' | 'h3';
  variant?: 'hero' | 'h1' | 'h2' | 'h3' | 'statement';
  id?: string;
  className?: string;
  children: React.ReactNode;
}

const VARIANT_CLASSES: Record<NonNullable<HeadingProps['variant']>, string> = {
  hero: 'type-hero',
  h1: 'type-h1',
  h2: 'type-h2',
  h3: 'type-h3',
  statement: 'type-statement',
};

export const Heading: React.FC<HeadingProps> = ({
  as = 'h2',
  variant = 'h2',
  id,
  className = '',
  children,
}) => {
  const Tag = as;
  return (
    <Tag id={id} className={`${VARIANT_CLASSES[variant]} ${className}`.trim()}>
      {children}
    </Tag>
  );
};

interface TextProps {
  variant?: 'kicker' | 'body-lg' | 'body' | 'caption' | 'tech' | 'mono';
  as?: 'p' | 'span' | 'div';
  className?: string;
  children: React.ReactNode;
}

const TEXT_CLASSES: Record<NonNullable<TextProps['variant']>, string> = {
  kicker: 'type-kicker',
  'body-lg': 'type-body-lg',
  body: 'type-body',
  caption: 'type-caption',
  tech: 'type-tech',
  mono: 'type-mono text-xs text-ink-primary',
};

export const Text: React.FC<TextProps> = ({
  variant = 'body',
  as = 'p',
  className = '',
  children,
}) => {
  const Tag = as;
  return <Tag className={`${TEXT_CLASSES[variant]} ${className}`.trim()}>{children}</Tag>;
};
