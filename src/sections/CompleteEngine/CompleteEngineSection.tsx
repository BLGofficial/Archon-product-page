import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, ChevronRight, Power } from 'lucide-react';
import { ASSET_MANIFEST } from '../../config/assets';
import { ARCHON_MODULES, ModuleKey, PRODUCT_INFO } from '../../config/product';
import { gsap } from '../../animations/gsap/config';
import { useSectionAnimation } from '../../animations/engine';
import { scrollToSection } from '../../animations/hooks/useSmoothScroll';
import { buildCompleteEngineTimeline } from '../../animations/timelines/completeEngineTimeline';
import { SectionWrapper } from '../../components/layout/SectionWrapper';
import { SectionIndicator } from '../../components/navigation/SectionIndicator';
import { Heading, Text } from '../../components/typography/Typography';
import { Button } from '../../components/buttons/Button';
import { ModuleScreenshot } from '../../components/cards/ModuleScreenshot';

const EQCurveVisualizer = lazy(() =>
  import('../../visualizers/EQCurve/EQCurveVisualizer').then((m) => ({
    default: m.EQCurveVisualizer,
  }))
);
const CompressorCurveVisualizer = lazy(() =>
  import('../../visualizers/CompressorCurve/CompressorCurveVisualizer').then((m) => ({
    default: m.CompressorCurveVisualizer,
  }))
);
const HarmonicSpectrumVisualizer = lazy(() =>
  import('../../visualizers/HarmonicSpectrum/HarmonicSpectrumVisualizer').then((m) => ({
    default: m.HarmonicSpectrumVisualizer,
  }))
);
const StereoVectorscopeVisualizer = lazy(() =>
  import('../../visualizers/StereoVectorscope/StereoVectorscopeVisualizer').then((m) => ({
    default: m.StereoVectorscopeVisualizer,
  }))
);
const LimiterConsoleVisualizer = lazy(() =>
  import('../../visualizers/LoudnessMeter/LimiterConsoleVisualizer').then((m) => ({
    default: m.LimiterConsoleVisualizer,
  }))
);

interface CompleteEngineSectionProps {
  reducedMotion: boolean;
}

/**
 * Coordinates aligning subtle top-bar beacon highlights over the five module slots
 * visible in the unmodified full ARCHON plugin screenshot (left-to-right chain bar).
 */
const SCREENSHOT_SLOT_HIGHLIGHTS: Record<ModuleKey, { leftPct: number; widthPct: number }> = {
  eq: { leftPct: 1.4, widthPct: 13.8 },
  dynamics: { leftPct: 17.0, widthPct: 12.2 },
  harmonics: { leftPct: 31.1, widthPct: 12.2 },
  stereo: { leftPct: 45.1, widthPct: 12.2 },
  limiter: { leftPct: 59.1, widthPct: 12.2 },
};

const WORKFLOW_CONCISE_NOTES: Record<ModuleKey, string> = {
  eq: 'Shapes tonal balance across 20 Hz–20 kHz in Stereo, Mid, or Side mode over a live spectral reference.',
  dynamics: 'Controls dynamic range with a soft-knee transfer curve, Attack/Release shaping, and dual GR metering.',
  harmonics: 'Introduces selectable Tape, Tube, or Transistor saturation alongside overtone and frequency feedback displays.',
  stereo: 'Visualizes and adjusts spatial width, pan, and multi-band stereo spread with continuous −1 to +1 correlation.',
  limiter: 'Manages final ceiling protection alongside scrolling waveform history, Input/Output meters, and LUFS readouts.',
};

export const CompleteEngineSection: React.FC<CompleteEngineSectionProps> = ({
  reducedMotion,
}) => {
  const [selectedModule, setSelectedModule] = useState<ModuleKey>('eq');
  const sectionRef = useRef<HTMLElement | null>(null);
  const activePanelRef = useRef<HTMLDivElement | null>(null);

  const activeMod = useMemo(
    () => ARCHON_MODULES.find((m) => m.key === selectedModule) ?? ARCHON_MODULES[0],
    [selectedModule]
  );

  // Scroll-driven cinematic pull-back & gold environmental parallax via SectionAnimationController
  useSectionAnimation(
    'complete-engine',
    sectionRef,
    ({ element, profile, camera }) => {
      if (reducedMotion || profile.reducedMotion) return;
      buildCompleteEngineTimeline({ sectionEl: element, profile, camera });
    },
    [reducedMotion]
  );

  // Animate focused feature panel transition when switching between the five modules
  useEffect(() => {
    if (reducedMotion) return;
    const panel = activePanelRef.current;
    if (!panel) return;

    const tween = gsap.fromTo(
      panel,
      { opacity: 0, y: 14 },
      { opacity: 1, y: 0, duration: 0.42, ease: 'power3.out', clearProps: 'transform' }
    );

    return () => {
      tween.kill();
    };
  }, [selectedModule, reducedMotion]);

  const activeSlotOverlay = SCREENSHOT_SLOT_HIGHLIGHTS[selectedModule];

  return (
    <SectionWrapper
      ref={sectionRef}
      id="complete-engine"
      ariaLabelledBy="complete-engine-heading"
      spacing="lg"
      tone="obsidian"
      className="relative overflow-hidden"
    >
      {/* Editorial Section Header */}
      <div className="relative z-10 space-y-6 mb-10 lg:mb-14">
        <SectionIndicator index="08" label="Complete Mastering Engine" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
          <div className="lg:col-span-7 space-y-4">
            <Heading as="h2" variant="h1" id="complete-engine-heading">
              Five dedicated processors inside one frontal mastering surface
            </Heading>
          </div>
          <div className="lg:col-span-5">
            <Text variant="body-lg">
              Every module presented above lives within a single structured VST3 window paired with
              continuous metering. Select any stage below to highlight its position in the ARCHON
              workspace and explore its interactive visualization.
            </Text>
          </div>
        </div>
      </div>

      {/* HERO COMPOSITION: Actual Unmodified Complete ARCHON Plugin Screenshot Centerpiece */}
      <div className="ce-hero-stage relative mb-12 lg:mb-16">
        {/* Subtle Gold Environmental Illumination with Scroll Parallax */}
        <div
          aria-hidden="true"
          className="ce-gold-halo pointer-events-none absolute -inset-x-10 -inset-y-12 will-change-transform"
          style={{
            background:
              'radial-gradient(ellipse 68% 54% at 50% 48%, rgba(250,205,104,0.16) 0%, rgba(217,164,65,0.06) 40%, rgba(9,9,9,0) 74%)',
          }}
        />

        {/* Frontal Hardware Showcase Frame */}
        <figure className="ce-hero-frame relative z-10 will-change-transform rounded-[var(--radius-lg)] archon-surface-floating border border-[var(--border-metallic-gold)] overflow-hidden shadow-[var(--shadow-deep)]">
          {/* Top Engineering Frame Bar */}
          <div className="px-4 sm:px-6 py-3 border-b border-[var(--border-hairline)] bg-obsidian/90 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="type-mono text-[11px] tracking-[0.16em] text-gold uppercase">
                ARCHON Mastering Edition · Complete Interface
              </span>
              <span aria-hidden="true" className="hidden sm:inline text-ink-primary/20">·</span>
              <span className="hidden sm:inline type-mono text-[10px] text-ink-secondary">
                {PRODUCT_INFO.brand}
              </span>
            </div>
            <span className="type-mono text-[10px] tracking-[0.14em] text-cyan-signal uppercase">
              Focused: {activeMod.index} {activeMod.shortName}
            </span>
          </div>

          {/* Original Full Plugin Screenshot (Never regenerated or approximated) */}
          <div className="relative bg-obsidian p-2 sm:p-4">
            <div className="relative w-full overflow-hidden rounded-[var(--radius-sm)] border border-[var(--border-hairline)]">
              <img
                src={ASSET_MANIFEST.images.pluginMain.src}
                srcSet={ASSET_MANIFEST.images.pluginMain.srcSet}
                sizes={ASSET_MANIFEST.images.pluginMain.sizes}
                width={ASSET_MANIFEST.images.pluginMain.width}
                height={ASSET_MANIFEST.images.pluginMain.height}
                loading="lazy"
                decoding="async"
                alt={ASSET_MANIFEST.images.pluginMain.alt}
                referrerPolicy="no-referrer"
                className="w-full h-auto block select-none"
              />

              {/* Subtle Non-Obstructive Module Indicator Beacon aligned with the active slot in the chain bar */}
              <div
                aria-hidden="true"
                className="hidden sm:block pointer-events-none absolute top-[9.4%] h-[14.2%] rounded-[6px] border-2 border-gold shadow-[0_0_24px_rgba(250,205,104,0.38)] transition-all duration-300 ease-out"
                style={{
                  left: `${activeSlotOverlay.leftPct}%`,
                  width: `${activeSlotOverlay.widthPct}%`,
                }}
              />
            </div>
          </div>

          <figcaption className="px-4 sm:px-6 py-3 border-t border-[var(--border-hairline)] bg-[var(--color-surface-deep)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-ink-secondary">
            <span>
              Original ARCHON Mastering Edition VST3 interface capture showing the five-module top
              chain bar, main editing viewport, and right-hand Input / Output LUFS metering stack.
            </span>
            <span className="type-mono text-[10px] text-amber shrink-0">
              Source-of-Truth Capture
            </span>
          </figcaption>
        </figure>
      </div>

      {/* MASTERING WORKFLOW & INTERACTIVE MODULE NAVIGATION BAR (Supplied 01 -> 05 Order) */}
      <div className="ce-workflow-bar relative z-10 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <span className="type-mono text-[10px] tracking-[0.2em] text-gold uppercase">
              Interactive Module Architecture
            </span>
            <p className="text-sm text-ink-secondary max-w-2xl">
              Displayed in their supplied interface sequence. Each stage carries its own power
              toggle and can be engaged, bypassed, or used selectively according to the master.
            </p>
          </div>
          <span className="type-mono text-[11px] text-cyan-signal shrink-0">
            Select a module to inspect &amp; animate
          </span>
        </div>

        {/* Interactive 5-Module Navigation Rail */}
        <div
          role="tablist"
          aria-label="ARCHON Complete Engine modules"
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3"
        >
          {ARCHON_MODULES.map((mod, idx) => {
            const isSelected = mod.key === selectedModule;
            return (
              <div key={mod.key} className="relative flex items-stretch">
                <button
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`complete-engine-panel-${mod.key}`}
                  onClick={() => setSelectedModule(mod.key)}
                  className={`group w-full text-left rounded-[var(--radius-md)] p-4 border transition-all duration-200 cursor-pointer flex flex-col justify-between gap-3 ${
                    isSelected
                      ? 'archon-surface-elevated border-[var(--border-metallic-gold)] shadow-[var(--glow-gold-subtle)]'
                      : 'archon-surface-recessed border-[var(--border-subtle)] hover:border-[var(--border-metallic)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`type-mono text-xs font-semibold tracking-[0.14em] ${
                        isSelected ? 'text-gold' : 'text-ink-secondary group-hover:text-gold'
                      }`}
                    >
                      {mod.index}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1 text-[10px] type-mono ${
                        isSelected ? 'text-gold' : 'text-ink-secondary/75'
                      }`}
                    >
                      <Power className="w-3 h-3" />
                      <span>{isSelected ? 'FOCUSED' : 'STAGE'}</span>
                    </span>
                  </div>

                  <div>
                    <div
                      className={`font-display text-sm font-semibold tracking-[0.02em] ${
                        isSelected ? 'text-ink-primary' : 'text-ink-primary/80 group-hover:text-ink-primary'
                      }`}
                    >
                      {mod.shortName}
                    </div>
                    <div className="text-[11px] text-ink-secondary mt-1 line-clamp-1">
                      {mod.title}
                    </div>
                  </div>

                  {/* Subtle active bottom highlight bar */}
                  <div
                    aria-hidden="true"
                    className={`h-[2px] w-full rounded-full transition-colors ${
                      isSelected
                        ? 'bg-gradient-to-r from-cyan-signal via-gold to-amber'
                        : 'bg-white/[0.06] group-hover:bg-white/[0.14]'
                    }`}
                  />
                </button>

                {/* Subtle directional signal-flow chevron between stages on desktop */}
                {idx < ARCHON_MODULES.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="hidden lg:flex items-center justify-center absolute -right-2.5 top-1/2 -translate-y-1/2 z-10 w-5 h-5 rounded-full bg-obsidian border border-[var(--border-hairline)] text-ink-secondary/60 pointer-events-none"
                  >
                    <ChevronRight className="w-3 h-3" />
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Focused Live Feature Panel (Brings together all five interactive visualizers) */}
        <div
          id={`complete-engine-panel-${activeMod.key}`}
          role="tabpanel"
          aria-label={`${activeMod.index} ${activeMod.title} interactive overview`}
          ref={activePanelRef}
          className="space-y-5 pt-2"
        >
          {/* Concise Focused Module Brief & Original Module Thumbnail */}
          <div className="rounded-[var(--radius-lg)] archon-surface-elevated border border-[var(--border-subtle)] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 min-w-0">
              <div className="w-28 sm:w-32 aspect-[16/11] rounded-[var(--radius-sm)] overflow-hidden border border-[var(--border-metallic-gold)] bg-[var(--color-surface-deep)] shrink-0">
                <ModuleScreenshot moduleKey={activeMod.key} fit="meet" />
              </div>

              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2.5">
                  <span className="type-mono text-xs font-semibold text-gold">
                    {activeMod.index}
                  </span>
                  <span aria-hidden="true" className="text-ink-primary/25">—</span>
                  <h3 className="font-display text-base sm:text-lg font-semibold text-ink-primary uppercase tracking-[0.04em]">
                    {activeMod.title}
                  </h3>
                </div>
                <p className="text-sm text-ink-secondary leading-relaxed max-w-2xl">
                  {WORKFLOW_CONCISE_NOTES[activeMod.key]}
                </p>
              </div>
            </div>

            <Button
              variant="gold-outline"
              size="sm"
              onClick={() => scrollToSection(activeMod.sectionId)}
              className="self-start lg:self-center shrink-0"
            >
              <span>Open Full {activeMod.shortName} Section</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-gold" />
            </Button>
          </div>

          {/* Mounted Interactive Visualization for the Selected Module (Dynamically Loaded) */}
          <div key={activeMod.key}>
            <Suspense
              fallback={
                <div className="min-h-[420px] rounded-[var(--radius-lg)] archon-surface-elevated border border-[var(--border-metallic)] flex items-center justify-center">
                  <span className="type-mono text-xs text-ink-secondary">
                    Loading {activeMod.title} interface…
                  </span>
                </div>
              }
            >
              {selectedModule === 'eq' && <EQCurveVisualizer reducedMotion={reducedMotion} />}
              {selectedModule === 'dynamics' && (
                <CompressorCurveVisualizer reducedMotion={reducedMotion} />
              )}
              {selectedModule === 'harmonics' && (
                <HarmonicSpectrumVisualizer reducedMotion={reducedMotion} />
              )}
              {selectedModule === 'stereo' && (
                <StereoVectorscopeVisualizer reducedMotion={reducedMotion} />
              )}
              {selectedModule === 'limiter' && (
                <LimiterConsoleVisualizer reducedMotion={reducedMotion} />
              )}
            </Suspense>
          </div>
        </div>
      </div>

      {/* Frontal Product Summary & Clean Transition into Section 09 — Comparison */}
      <div className="ce-comparison-bridge relative z-10 mt-14 lg:mt-16 rounded-[var(--radius-lg)] archon-surface-glass p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <span className="type-mono text-[10px] tracking-[0.22em] text-cyan-signal uppercase">
              Next · 09
            </span>
            <span aria-hidden="true" className="text-ink-primary/20">·</span>
            <span className="type-mono text-[10px] tracking-[0.18em] text-gold uppercase">
              A/B Recall &amp; Reference Monitoring
            </span>
          </div>
          <p className="font-display text-sm sm:text-base font-medium text-ink-primary">
            Compare configurations with built-in A/B recall, Bypass, Gain Match, Mono, and Reference
            monitoring.
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={() => scrollToSection('comparison')}
          className="self-start md:self-center shrink-0"
        >
          <span>Explore Comparison Tools</span>
          <ArrowDownRight className="w-4 h-4" />
        </Button>
      </div>
    </SectionWrapper>
  );
};
