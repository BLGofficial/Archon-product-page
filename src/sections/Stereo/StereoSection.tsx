import React, { useCallback, useRef, useState } from 'react';
import { ArrowDownRight, Compass } from 'lucide-react';
import { ARCHON_MODULES } from '../../config/product';
import { useSectionAnimation } from '../../animations/engine';
import { scrollToSection } from '../../animations/hooks/useSmoothScroll';
import {
  buildStereoRevealTimeline,
  StereoRevealState,
} from '../../animations/timelines/stereoTimeline';
import { SectionWrapper } from '../../components/layout/SectionWrapper';
import { SectionIndicator } from '../../components/navigation/SectionIndicator';
import { Heading, Text } from '../../components/typography/Typography';
import { ModuleLabel } from '../../components/typography/ModuleLabel';
import { TechnicalSpecCard } from '../../components/cards/TechnicalSpecCard';
import { ModuleScreenshot } from '../../components/cards/ModuleScreenshot';
import { StereoVectorscopeVisualizer } from '../../visualizers/StereoVectorscope/StereoVectorscopeVisualizer';

interface StereoSectionProps {
  reducedMotion?: boolean;
}

const FULL_REVEAL_STATE: StereoRevealState = {
  signalReveal: 1,
  widthPreview: null,
};

export const StereoSection: React.FC<StereoSectionProps> = ({ reducedMotion = false }) => {
  const mod = ARCHON_MODULES[3];
  const sectionRef = useRef<HTMLElement | null>(null);
  const userInteractedRef = useRef<boolean>(false);

  const [revealState, setRevealState] = useState<StereoRevealState>(
    reducedMotion ? FULL_REVEAL_STATE : { signalReveal: 0, widthPreview: 24 }
  );

  const handleUserInteract = useCallback(() => {
    if (!userInteractedRef.current) {
      userInteractedRef.current = true;
      setRevealState(FULL_REVEAL_STATE);
    }
  }, []);

  useSectionAnimation(
    'stereo',
    sectionRef,
    ({ element, profile }) => {
      if (reducedMotion || profile.reducedMotion) {
        setRevealState(FULL_REVEAL_STATE);
        return;
      }

      buildStereoRevealTimeline({
        sectionEl: element,
        userInteractedRef,
        onRevealStateUpdate: (next) => {
          if (!userInteractedRef.current) {
            setRevealState(next);
          }
        },
      });
    },
    [reducedMotion]
  );

  return (
    <SectionWrapper
      ref={sectionRef}
      id="stereo"
      ariaLabelledBy="stereo-heading"
      spacing="lg"
      tone="deep"
    >
      {/* Editorial Module Header */}
      <div className="space-y-6 mb-10 lg:mb-12">
        <SectionIndicator index="06" label="Module 04 · Stereo Imaging" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
          <div className="lg:col-span-6 space-y-4">
            <ModuleLabel index={mod.index} name={mod.shortName} subtitle={mod.subtitle} />
            <Heading as="h2" variant="h1" id="stereo-heading">
              {mod.title}
            </Heading>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <Text variant="body-lg">{mod.summary}</Text>
            <div className="inline-flex items-center gap-2.5 text-xs type-mono text-ink-secondary">
              <Compass className="w-3.5 h-3.5 text-gold shrink-0" />
              <span>
                Compare Narrow, Centered, and Wide states or adjust Width, Pan, Space, and the four
                multi-band width controls to reshape the 3D vectorscope and correlation readout.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Centerpiece Full-Width Geometrically Stable 3D Stereo Imaging Console */}
      <div className="mb-10 lg:mb-12">
        <StereoVectorscopeVisualizer
          reducedMotion={reducedMotion}
          revealState={revealState}
          onUserInteract={handleUserInteract}
        />
      </div>

      {/* Authentic Supplied Stereo Imaging Reference Screenshot & Verified Specifications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch mb-8">
        <figure className="lg:col-span-7 rounded-[var(--radius-lg)] archon-surface-elevated border border-[var(--border-subtle)] overflow-hidden flex flex-col justify-between">
          <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2">
            <span className="type-mono text-[11px] text-gold tracking-[0.12em] uppercase">
              Reference · 04 Stereo Imaging Panel
            </span>
            <span className="type-mono text-[10px] text-ink-secondary">Original Module Capture</span>
          </div>
          <div className="p-3 bg-[var(--color-surface-deep)] flex-1 flex items-center">
            <div className="w-full aspect-[458/344] max-h-[320px] mx-auto rounded-[var(--radius-sm)] overflow-hidden border border-[var(--border-hairline)]">
              <ModuleScreenshot moduleKey="stereo" fit="meet" />
            </div>
          </div>
          <figcaption className="px-4 py-3 border-t border-[var(--border-hairline)] text-xs text-ink-secondary">
            Supplied ARCHON 04 Stereo Imaging view featuring the central polar vectorscope, −1 to +1
            phase correlation meter, Width / Pan / Space controls, and multi-band width knobs.
          </figcaption>
        </figure>

        <div className="lg:col-span-5 flex">
          <TechnicalSpecCard
            title="Stereo Architecture"
            meta="−1 to +1 Phase"
            controls={mod.observedControls}
            footerNote="Display: Circular polar vectorscope with cyan signal field and continuous −1 to +1 correlation metering."
            className="w-full flex flex-col justify-between"
          />
        </div>
      </div>

      {/* Step 6: Architectural Handoff Bridge into 05 Limiter / Loudness */}
      <div className="stereo-limiter-bridge rounded-[var(--radius-md)] archon-surface-glass px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="type-mono text-[10px] tracking-[0.22em] text-cyan-signal">
            FINAL STAGE · 05
          </span>
          <span className="font-display text-xs sm:text-sm tracking-[0.08em] text-ink-primary uppercase">
            Limiter / Loudness & True Peak Protection
          </span>
        </div>

        <button
          type="button"
          onClick={() => scrollToSection('limiter')}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-[var(--radius-sm)] border border-[var(--border-metallic-gold)] bg-gold/10 text-xs type-mono text-gold hover:bg-gold/18 transition-colors cursor-pointer self-start sm:self-auto"
        >
          <span>Continue to Limiter / Loudness</span>
          <ArrowDownRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </SectionWrapper>
  );
};
