import React from 'react';

interface FeatureSplitLayoutProps {
  content: React.ReactNode;
  media: React.ReactNode;
  mediaPosition?: 'right' | 'left';
  align?: 'stretch' | 'center' | 'start';
  className?: string;
}

/**
 * Reusable asymmetric 5/7 product feature layout with generous desktop breathing room
 * and clean readable vertical stacking on tablet and mobile viewports.
 */
export const FeatureSplitLayout: React.FC<FeatureSplitLayoutProps> = ({
  content,
  media,
  mediaPosition = 'right',
  align = 'stretch',
  className = '',
}) => {
  const alignClass =
    align === 'center' ? 'items-center' : align === 'start' ? 'items-start' : 'items-stretch';

  const contentOrder = mediaPosition === 'left' ? 'order-1 lg:order-2' : 'order-1';
  const mediaOrder = mediaPosition === 'left' ? 'order-2 lg:order-1' : 'order-2';

  return (
    <div
      className={`grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 ${alignClass} ${className}`.trim()}
    >
      <div className={`lg:col-span-5 flex flex-col justify-between gap-7 ${contentOrder}`}>
        {content}
      </div>
      <div className={`lg:col-span-7 ${mediaOrder}`}>{media}</div>
    </div>
  );
};
