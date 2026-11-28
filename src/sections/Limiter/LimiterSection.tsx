import React, { useRef } from 'react';
import { Activity, ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { ARCHON_MODULES } from '../../config/product';
import { useSectionAnimation } from '../../animations/engine';
import { scrollToSection } from '../../animations/hooks/useSmoothScroll';
import { buildLimiterRevealTimeline } from '../../animations/timelines/limiterTimeline';
import { SectionWrapper } from '../../components/layout/SectionWrapper';
import { SectionIndicator } from '../../components/navigation/SectionIndicator';
import { Heading, Text } from '../../components/typography/Typography';
import { ModuleLabel } from '../../components/typography/ModuleLabel';
import { TechnicalSpecCard } from '../../components/cards/TechnicalSpecCard';
import { ModuleScreenshot } from '../../components/cards/ModuleScreenshot';
import { Button } from '../../components/buttons/Button';
import { LimiterConsoleVisualizer } from '../../visualizers/LoudnessMeter/LimiterConsoleVisualizer';

interface LimiterSectionProps {
  reducedMotion?: boolean;
}

export const LimiterSection: React.FC<LimiterSectionProps> = ({ reducedMotion = false }) => {
  const mod = ARCHON_MODULES[4];
  const sectionRef = useRef<HTMLElement | null>(null);

  useSectionAnimation(
    'limiter',
    sectionRef,
    ({ element, profile }) => {
      if (reducedMotion || profile.reducedMotion) return;
      buildLimiterRevealTimeline(element);
    },
    [reducedMotion]
  );

  return (
    <SectionWrapper
      ref={sectionRef}
      id="limiter"
      ariaLabelledBy="limiter-heading"
      spacing="lg"
      tone="obsidian"
    >
      {/* Editorial Module Header */}
      <div className="space-y-6 mb-10 lg:mb-12">
        <SectionIndicator index="07" label="Module 05 · Limiter / Loudness" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
          <div className="lg:col-span-6 space-y-4">
            <ModuleLabel index={mod.index} name={mod.shortName} subtitle={mod.subtitle} />
            <Heading as="h2" variant="h1" id="limiter-heading">
              {mod.title}
            </Heading>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <Text variant="body-lg">{mod.summary}</Text>
            <div className="inline-flex items-center gap-2.5 text-xs type-mono text-ink-secondary">
              <Activity className="w-3.5 h-3.5 text-gold shrink-0" />
              <span>
                Inspect scrolling waveform history, L/R Input & Output meters, Gain Reduction, and
                LUFS / True Peak demonstration readouts calibrated from the ARCHON reference display.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Centerpiece Full-Width ARCHON Limiter / Loudness Monitoring Console */}
      <div className="mb-10 lg:mb-12">
        <LimiterConsoleVisualizer reducedMotion={reducedMotion} />
      </div>

      {/* Authentic Supplied Limiter Screenshot Reference & Verified Specifications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch mb-16 lg:mb-20">
        <figure className="lg:col-span-7 rounded-[var(--radius-lg)] archon-surface-elevated border border-[var(--border-subtle)] overflow-hidden flex flex-col justify-between">
          <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2">
            <span className="type-mono text-[11px] text-gold tracking-[0.12em] uppercase">
              Reference · 05 Limiter Panel
            </span>
            <span className="type-mono text-[10px] text-ink-secondary">Original Module Capture</span>
          </div>
          <div className="p-3 bg-[var(--color-surface-deep)] flex-1 flex items-center">
            <div className="w-full aspect-[478/344] max-h-[320px] mx-auto rounded-[var(--radius-sm)] overflow-hidden border border-[var(--border-hairline)]">
              <ModuleScreenshot moduleKey="limiter" fit="meet" />
            </div>
          </div>
          <figcaption className="px-4 py-3 border-t border-[var(--border-hairline)] text-xs text-ink-secondary">
            Supplied ARCHON 05 Limiter / Loudness capture showing Scrolling Waveform History, Input
            / Gain Reduction / Output meters, −14.0 LUFS / −13.2 LUFS readouts, and Threshold
            through Lookahead controls.
          </figcaption>
        </figure>

        <div className="lg:col-span-5 flex">
          <TechnicalSpecCard
            title="Limiter Architecture"
            meta="LUFS & dBTP"
            controls={mod.observedControls}
            footerNote="Reference Metering: Input/Output dBFS, Gain Reduction, Integrated & Short-Term LUFS, and True Peak dBTP."
            className="w-full flex flex-col justify-between"
          />
        </div>
      </div>

      {/* Final Pull-Back Camera Transition Revealing All Five ARCHON Processing Modules */}
      <div className="limiter-pullback-stage pt-10 border-t border-[var(--border-hairline)]">
        <div className="limiter-pullback-camera will-change-transform rounded-[var(--radius-lg)] archon-surface-elevated border border-[var(--border-metallic)] p-5 sm:p-7 lg:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="type-mono text-[11px] tracking-[0.2em] text-gold uppercase">
                Complete Signal Chain · 01 → 05
              </span>
              <Heading as="h3" variant="h2" className="text-xl sm:text-2xl lg:text-3xl">
                Five Processing Stages. One Mastering Instrument.
              </Heading>
            </div>

            <Button
              variant="gold-outline"
              size="sm"
              onClick={() => scrollToSection('complete-engine')}
              className="self-start md:self-auto shrink-0"
            >
              <span>Inspect Complete Workspace</span>
              <ArrowDownRight className="w-3.5 h-3.5 text-gold" />
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {ARCHON_MODULES.map((stage) => {
              const isLimiter = stage.key === 'limiter';
              return (
                <button
                  key={stage.key}
                  type="button"
                  onClick={() => scrollToSection(stage.sectionId)}
                  className={`limiter-pullback-card group text-left rounded-[var(--radius-md)] overflow-hidden border transition-all cursor-pointer flex flex-col justify-between ${
                    isLimiter
                      ? 'border-[var(--border-metallic-gold)] bg-obsidian shadow-[var(--glow-gold-subtle)]'
                      : 'border-[var(--border-subtle)] bg-obsidian/80 hover:border-[var(--border-metallic-gold)]'
                  }`}
                >
                  <div className="p-2.5 bg-[var(--color-surface-deep)] border-b border-[var(--border-hairline)]">
                    <div className="aspect-[16/11] w-full rounded-[3px] overflow-hidden">
                      <ModuleScreenshot moduleKey={stage.key} fit="meet" />
                    </div>
                  </div>
                  <div className="px-3 py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="block type-mono text-[10px] text-gold">{stage.index}</span>
                      <span className="block font-display text-xs font-medium text-ink-primary truncate">
                        {stage.shortName}
                      </span>
                    </div>
                    <ArrowUpRight className="w-3.5 h-3.5 text-ink-secondary group-hover:text-gold transition-colors shrink-0" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </SectionWrapper>
  );
};
