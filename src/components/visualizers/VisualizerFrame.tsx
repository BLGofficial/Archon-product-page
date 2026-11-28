import React from 'react';
import { FloatingInterfacePanel } from '../cards/FloatingInterfacePanel';

interface VisualizerFrameProps {
  title: string;
  readoutLabel: string;
  disclaimer?: string;
  children: React.ReactNode;
  className?: string;
}

export const VisualizerFrame: React.FC<VisualizerFrameProps> = ({
  title,
  readoutLabel,
  disclaimer = 'Interface visualization scaffold — distinct from native VST3 DSP processing.',
  children,
  className = '',
}) => {
  return (
    <FloatingInterfacePanel
      title={title}
      readout={readoutLabel}
      footer={disclaimer}
      className={className}
      bodyClassName="p-5 sm:p-7 bg-[var(--surface-recessed-panel)] flex items-center justify-center min-h-[240px]"
    >
      {children}
    </FloatingInterfacePanel>
  );
};
