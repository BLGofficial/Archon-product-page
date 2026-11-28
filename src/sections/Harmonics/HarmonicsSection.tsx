import React, { useCallback, useRef, useState } from 'react';
import { ArrowDownRight, Flame } from 'lucide-react';
import { ARCHON_MODULES } from '../../config/product';
import { useSectionAnimation } from '../../animations/engine';
import { scrollToSection } from '../../animations/hooks/useSmoothScroll';
import {
  buildHarmonicsRevealTimeline,
  HarmonicsRevealState,
} from '../../animations/timelines/harmonicsTimeline';
import { SectionWrapper } from '../../components/layout/SectionWrapper';
import { SectionIndicator } from '../../components/navigation/SectionIndicator';
import { Heading, Text } from '../../components/typography/Typography';
import { ModuleLabel } from '../../components/typography/ModuleLabel';
import { TechnicalSpecCard } from '../../components/cards/TechnicalSpecCard';
import { ModuleScreenshot } from '../../components/cards/ModuleScreenshot';
import { HarmonicMode } from '../../visualizers/HarmonicSpectrum/harmonicsMath';
import { HarmonicSpectrumVisualizer } from '../../visualizers/HarmonicSpectrum/HarmonicSpectrumVisualizer';

interface HarmonicsSectionProps {
  reducedMotion?: boolean;
}

const FULL_REVEAL_STATE: HarmonicsRevealState = {
  fundamentalReveal: 1,
  harmonicsReveal: 1,
  colorMix: 1,
  distributionReveal: 1,
};

export const HarmonicsSection: React.FC<HarmonicsSectionProps> = ({ reducedMotion = false }) => {
  const mod = ARCHON_MODULES[2];
  const sectionRef = useRef<HTMLElement | null>(null);
  const userInteractedRef = useRef<boolean>(false);

  const [revealState, setRevealState] = useState<HarmonicsRevealState>(
    reducedMotion
      ? FULL_REVEAL_STATE
      : { fundamentalReveal: 0, harmonicsReveal: 0, colorMix: 0, distributionReveal: 0 }
  );
  const [showcaseMode, setShowcaseMode] = useState<HarmonicMode | null>(null);

  const handleUserInteract = useCallback(() => {
    if (!userInteractedRef.current) {
      userInteractedRef.current = true;
      setShowcaseMode(null);
      setRevealState(FULL_REVEAL_STATE);
    }
  }, []);

  useSectionAnimation(
    'harmonics',
    sectionRef,
    ({ element, profile }) => {
      if (reducedMotion || profile.reducedMotion) {
        setRevealState(FULL_REVEAL_STATE);
        return;
      }

      buildHarmonicsRevealTimeline({
        sectionEl: element,
        userInteractedRef,
        onRevealStateUpdate: (next) => {
          if (!userInteractedRef.current) {
            setRevealState(next);
          }
        },
        onModeShowcaseChange: (mode) => {
          if (!userInteractedRef.current) {
            setShowcaseMode(mode);
          }
        },
      });
    },
    [reducedMotion]
  );

  return (
    <SectionWrapper
      ref={sectionRef}
      id="harmonics"
      ariaLabelledBy="harmonics-heading"
      spacing="lg"
      tone="obsidian"
    >
      {/* Editorial Module Header */}
      <div className="space-y-6 mb-10 lg:mb-12">
        <SectionIndicator index="05" label="Module 03 · Harmonics" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
          <div className="lg:col-span-6 space-y-4">
            <ModuleLabel index={mod.index} name={mod.shortName} subtitle={mod.subtitle} />
            <Heading as="h2" variant="h1" id="harmonics-heading">
              {mod.title}
            </Heading>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <Text variant="body-lg">{mod.summary}</Text>
            <div className="inline-flex items-center gap-2.5 text-xs type-mono text-ink-secondary">
              <Flame className="w-3.5 h-3.5 text-gold shrink-0" />
              <span>
                Switch between Tape, Tube, and Transistor modes or adjust Drive, Warmth, Wet/Dry
                Mix, and Bias to inspect harmonic overtone behavior.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Centerpiece Full-Width Deterministic Canvas Harmonics Console */}
      <div className="mb-10 lg:mb-12">
        <HarmonicSpectrumVisualizer
          reducedMotion={reducedMotion}
          revealState={revealState}
          showcaseMode={showcaseMode}
          onUserInteract={handleUserInteract}
        />
      </div>

      {/* Authentic Supplied Harmonics Module Screenshot & Verified Specifications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch mb-8">
        <figure className="lg:col-span-7 rounded-[var(--radius-lg)] archon-surface-elevated border border-[var(--border-subtle)] overflow-hidden flex flex-col justify-between">
          <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2">
            <span className="type-mono text-[11px] text-gold tracking-[0.12em] uppercase">
              Reference · 03 Harmonics Panel
            </span>
            <span className="type-mono text-[10px] text-ink-secondary">Original Module Capture</span>
          </div>
          <div className="p-3 bg-[var(--color-surface-deep)] flex-1 flex items-center">
            <div className="w-full aspect-[380/344] max-h-[320px] mx-auto rounded-[var(--radius-sm)] overflow-hidden border border-[var(--border-hairline)]">
              <ModuleScreenshot moduleKey="harmonics" fit="meet" />
            </div>
          </div>
          <figcaption className="px-4 py-3 border-t border-[var(--border-hairline)] text-xs text-ink-secondary">
            Supplied ARCHON 03 Harmonics view showing the nonlinear transfer curve, spectral
            overtone bars, Harmonic Feedback distribution, and Tape / Tube / Transistor modes.
          </figcaption>
        </figure>

        <div className="lg:col-span-5 flex">
          <TechnicalSpecCard
            title="Harmonics Architecture"
            meta="3 Circuit Modes"
            modes={mod.modes}
            controls={mod.observedControls}
            footerNote="Display: Nonlinear saturation transfer curve paired with spectral harmonic overtones and frequency distribution."
            className="w-full flex flex-col justify-between"
          />
        </div>
      </div>

      {/* Step 6: Clean Architectural Handoff Bridge into 04 Stereo Imaging */}
      <div className="harm-stereo-bridge rounded-[var(--radius-md)] archon-surface-glass px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="type-mono text-[10px] tracking-[0.22em] text-cyan-signal">
            NEXT STAGE · 04
          </span>
          <span className="font-display text-xs sm:text-sm tracking-[0.08em] text-ink-primary uppercase">
            Stereo Imaging & Spatial Width
          </span>
        </div>

        <button
          type="button"
          onClick={() => scrollToSection('stereo')}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-[var(--radius-sm)] border border-[var(--border-metallic-gold)] bg-gold/10 text-xs type-mono text-gold hover:bg-gold/18 transition-colors cursor-pointer self-start sm:self-auto"
        >
          <span>Continue to Stereo Imaging</span>
          <ArrowDownRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </SectionWrapper>
  );
};
