import React, { useCallback, useRef, useState } from 'react';
import { Sliders } from 'lucide-react';
import { ASSET_MANIFEST } from '../../config/assets';
import { ARCHON_MODULES } from '../../config/product';
import { gsap } from '../../animations/gsap/config';
import { useSectionAnimation } from '../../animations/engine';
import { buildEQRevealTimeline } from '../../animations/timelines/eqTimeline';
import { SectionWrapper } from '../../components/layout/SectionWrapper';
import { SectionIndicator } from '../../components/navigation/SectionIndicator';
import { Heading, Text } from '../../components/typography/Typography';
import { ModuleLabel } from '../../components/typography/ModuleLabel';
import { TechnicalSpecCard } from '../../components/cards/TechnicalSpecCard';
import { ModuleScreenshot } from '../../components/cards/ModuleScreenshot';
import {
  BandPreviewValues,
  EQCurveVisualizer,
} from '../../visualizers/EQCurve/EQCurveVisualizer';

interface EQSectionProps {
  reducedMotion?: boolean;
}

export const EQSection: React.FC<EQSectionProps> = ({ reducedMotion = false }) => {
  const mod = ARCHON_MODULES[0];
  const sectionRef = useRef<HTMLElement | null>(null);
  const userInteractedRef = useRef<boolean>(false);
  const [band4Preview, setBand4Preview] = useState<BandPreviewValues | null>(null);

  const handleUserInteract = useCallback(() => {
    if (!userInteractedRef.current) {
      userInteractedRef.current = true;
      setBand4Preview(null);
      const sectionEl = sectionRef.current;
      if (sectionEl) {
        const curveEl = sectionEl.querySelector('.eq-curve-path');
        if (curveEl) {
          gsap.set(curveEl, { clearProps: 'strokeDasharray,strokeDashoffset' });
        }
      }
    }
  }, []);

  useSectionAnimation(
    'eq',
    sectionRef,
    ({ element, profile }) => {
      if (reducedMotion || profile.reducedMotion) return;
      buildEQRevealTimeline({
        sectionEl: element,
        userInteractedRef,
        onBandPreviewUpdate: setBand4Preview,
      });
    },
    [reducedMotion]
  );

  return (
    <SectionWrapper
      ref={sectionRef}
      id="eq"
      ariaLabelledBy="eq-heading"
      spacing="lg"
      tone="obsidian"
    >
      {/* Editorial Module Header */}
      <div className="space-y-6 mb-10 lg:mb-12">
        <SectionIndicator index="03" label="Module 01 · Parametric EQ" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
          <div className="lg:col-span-6 space-y-4">
            <ModuleLabel index={mod.index} name={mod.shortName} subtitle={mod.subtitle} />
            <Heading as="h2" variant="h1" id="eq-heading">
              {mod.title}
            </Heading>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <Text variant="body-lg">{mod.summary}</Text>
            <div className="inline-flex items-center gap-2.5 text-xs type-mono text-ink-secondary">
              <Sliders className="w-3.5 h-3.5 text-gold shrink-0" />
              <span>
                Drag any of the five gold frequency nodes or adjust Frequency, Gain, Q, and Stereo /
                Mid / Side modes below.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Centerpiece Full-Width Interactive ARCHON Parametric EQ Console */}
      <div className="mb-10 lg:mb-12">
        <EQCurveVisualizer
          reducedMotion={reducedMotion}
          band4Preview={band4Preview}
          onUserInteract={handleUserInteract}
        />
      </div>

      {/* Authentic Supplied Reference Captures & Verified EQ Specifications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Actual Supplied Full Plugin Screenshot */}
        <figure className="lg:col-span-5 rounded-[var(--radius-lg)] archon-surface-elevated border border-[var(--border-subtle)] overflow-hidden flex flex-col justify-between">
          <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2">
            <span className="type-mono text-[11px] text-gold tracking-[0.12em] uppercase">
              Reference · Full Plugin View
            </span>
            <span className="type-mono text-[10px] text-ink-secondary">VST3 Interface</span>
          </div>
          <div className="p-3 bg-[var(--color-surface-deep)] flex-1 flex items-center">
            <img
              src={ASSET_MANIFEST.images.pluginMain.src}
              alt={ASSET_MANIFEST.images.pluginMain.alt}
              referrerPolicy="no-referrer"
              loading="lazy"
              className="w-full h-auto rounded-[var(--radius-sm)] border border-[var(--border-hairline)] block"
            />
          </div>
          <figcaption className="px-4 py-3 border-t border-[var(--border-hairline)] text-xs text-ink-secondary">
            Actual ARCHON Mastering Edition workspace showing Parametric EQ active in slot 01 with
            Stereo/Mid/Side modes and Input/Output loudness meters.
          </figcaption>
        </figure>

        {/* Original EQ Module Collage Reference */}
        <figure className="lg:col-span-4 rounded-[var(--radius-lg)] archon-surface-elevated border border-[var(--border-subtle)] overflow-hidden flex flex-col justify-between">
          <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2">
            <span className="type-mono text-[11px] text-cyan-signal tracking-[0.12em] uppercase">
              Reference · 01 EQ Panel
            </span>
            <span className="type-mono text-[10px] text-ink-secondary">Module Capture</span>
          </div>
          <div className="p-3 bg-[var(--color-surface-deep)] flex-1 flex items-center">
            <div className="w-full aspect-[490/344] rounded-[var(--radius-sm)] overflow-hidden border border-[var(--border-hairline)]">
              <ModuleScreenshot moduleKey="eq" fit="meet" />
            </div>
          </div>
          <figcaption className="px-4 py-3 border-t border-[var(--border-hairline)] text-xs text-ink-secondary">
            Original 01 Parametric EQ module view from the five-module reference suite.
          </figcaption>
        </figure>

        {/* Verified EQ Technical Specification Card */}
        <div className="lg:col-span-3 flex">
          <TechnicalSpecCard
            title="EQ Architecture"
            meta="20 Hz – 20 kHz"
            modes={mod.modes}
            controls={mod.observedControls}
            footerNote="Display range: +12 dB to −12 dB over real-time spectrum analysis."
            className="w-full flex flex-col justify-between"
          />
        </div>
      </div>
    </SectionWrapper>
  );
};
