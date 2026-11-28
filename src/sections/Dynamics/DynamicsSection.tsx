import React, { useCallback, useRef, useState } from 'react';
import { Gauge } from 'lucide-react';
import { ARCHON_MODULES } from '../../config/product';
import { gsap } from '../../animations/gsap/config';
import { useSectionAnimation } from '../../animations/engine';
import { buildDynamicsRevealTimeline } from '../../animations/timelines/dynamicsTimeline';
import { SectionWrapper } from '../../components/layout/SectionWrapper';
import { SectionIndicator } from '../../components/navigation/SectionIndicator';
import { Heading, Text } from '../../components/typography/Typography';
import { ModuleLabel } from '../../components/typography/ModuleLabel';
import { TechnicalSpecCard } from '../../components/cards/TechnicalSpecCard';
import { ModuleScreenshot } from '../../components/cards/ModuleScreenshot';
import { CompressorCurveVisualizer } from '../../visualizers/CompressorCurve/CompressorCurveVisualizer';

interface DynamicsSectionProps {
  reducedMotion?: boolean;
}

export const DynamicsSection: React.FC<DynamicsSectionProps> = ({ reducedMotion = false }) => {
  const mod = ARCHON_MODULES[1];
  const sectionRef = useRef<HTMLElement | null>(null);
  const userInteractedRef = useRef<boolean>(false);
  const [thresholdPreview, setThresholdPreview] = useState<number | null>(null);

  const handleUserInteract = useCallback(() => {
    if (!userInteractedRef.current) {
      userInteractedRef.current = true;
      setThresholdPreview(null);
      const sectionEl = sectionRef.current;
      if (sectionEl) {
        sectionEl
          .querySelectorAll('.dyn-unity-line, .dyn-transfer-curve')
          .forEach((el) => gsap.set(el, { clearProps: 'strokeDasharray,strokeDashoffset' }));
      }
    }
  }, []);

  useSectionAnimation(
    'dynamics',
    sectionRef,
    ({ element, profile }) => {
      if (reducedMotion || profile.reducedMotion) return;
      buildDynamicsRevealTimeline({
        sectionEl: element,
        userInteractedRef,
        onThresholdPreviewUpdate: setThresholdPreview,
      });
    },
    [reducedMotion]
  );

  return (
    <SectionWrapper
      ref={sectionRef}
      id="dynamics"
      ariaLabelledBy="dynamics-heading"
      spacing="lg"
      tone="deep"
    >
      {/* Editorial Module Header */}
      <div className="space-y-6 mb-10 lg:mb-12">
        <SectionIndicator index="04" label="Module 02 · Dynamics / Compressor" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
          <div className="lg:col-span-6 space-y-4">
            <ModuleLabel index={mod.index} name={mod.shortName} subtitle={mod.subtitle} />
            <Heading as="h2" variant="h1" id="dynamics-heading">
              {mod.title}
            </Heading>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <Text variant="body-lg">{mod.summary}</Text>
            <div className="inline-flex items-center gap-2.5 text-xs type-mono text-ink-secondary">
              <Gauge className="w-3.5 h-3.5 text-gold shrink-0" />
              <span>
                Drag the gold threshold point or adjust Threshold, Ratio, Attack, Release, and
                Makeup to inspect the transfer response and illustrative meters.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Centerpiece Full-Width Interactive ARCHON Dynamics Console */}
      <div className="mb-10 lg:mb-12">
        <CompressorCurveVisualizer
          reducedMotion={reducedMotion}
          thresholdPreview={thresholdPreview}
          onUserInteract={handleUserInteract}
        />
      </div>

      {/* Authentic Supplied Dynamics Module Screenshot & Verified Specifications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <figure className="lg:col-span-7 rounded-[var(--radius-lg)] archon-surface-elevated border border-[var(--border-subtle)] overflow-hidden flex flex-col justify-between">
          <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2">
            <span className="type-mono text-[11px] text-gold tracking-[0.12em] uppercase">
              Reference · 02 Dynamics Panel
            </span>
            <span className="type-mono text-[10px] text-ink-secondary">Original Module Capture</span>
          </div>
          <div className="p-3 bg-[var(--color-surface-deep)] flex-1 flex items-center">
            <div className="w-full aspect-[464/344] rounded-[var(--radius-sm)] overflow-hidden border border-[var(--border-hairline)]">
              <ModuleScreenshot moduleKey="dynamics" fit="meet" />
            </div>
          </div>
          <figcaption className="px-4 py-3 border-t border-[var(--border-hairline)] text-xs text-ink-secondary">
            Supplied ARCHON 02 Dynamics / Compressor view displaying the transfer graph, dual GR
            meters, Input/Output dBFS columns, and Threshold through Makeup controls.
          </figcaption>
        </figure>

        <div className="lg:col-span-5 flex">
          <TechnicalSpecCard
            title="Dynamics Architecture"
            meta="Transfer & GR"
            controls={mod.observedControls}
            footerNote="Metering: Dual Gain Reduction (GR) columns paired with Input/Output dBFS and loudness telemetry."
            className="w-full flex flex-col justify-between"
          />
        </div>
      </div>
    </SectionWrapper>
  );
};
