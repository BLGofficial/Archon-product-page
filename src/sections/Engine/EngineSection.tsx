import React, { useCallback, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { ARCHON_MODULES, ModuleDefinition } from '../../config/product';
import { useMotionProfile, useSectionAnimation } from '../../animations/engine';
import { scrollToSection } from '../../animations/hooks/useSmoothScroll';
import { buildEngineScrollTimeline } from '../../animations/timelines/engineTimeline';
import { SectionWrapper } from '../../components/layout/SectionWrapper';
import { Container } from '../../components/layout/Container';
import { SectionIndicator } from '../../components/navigation/SectionIndicator';
import { Heading, Text } from '../../components/typography/Typography';
import { Button } from '../../components/buttons/Button';
import { ArchonVideo } from '../../components/video/ArchonVideo';
import { ModuleScreenshot } from '../../components/cards/ModuleScreenshot';

interface EngineSectionProps {
  reducedMotion: boolean;
}

/**
 * Section 02 — ARCHON Mastering Engine Overview ("Five Processing Dimensions").
 * Pairs 03-five-dimensions.mp4 with faithful crops of the supplied five-module collage.
 */
export const EngineSection: React.FC<EngineSectionProps> = ({ reducedMotion }) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const pinRef = useRef<HTMLDivElement | null>(null);
  const scrollProgressRef = useRef<number>(0);
  const motionProfile = useMotionProfile();
  const isDesktop = motionProfile.tier === 'desktop';
  const [activeIndex, setActiveIndex] = useState<number>(0);

  const handleActiveModuleChange = useCallback((idx: number) => {
    setActiveIndex(idx);
  }, []);

  useSectionAnimation(
    'engine',
    sectionRef,
    ({ element, profile, responsive, progress }) => {
      if (reducedMotion || profile.reducedMotion) return;
      const pinEl = pinRef.current;
      if (!pinEl) return;

      buildEngineScrollTimeline({
        sectionEl: element,
        pinEl,
        progressRef: scrollProgressRef,
        moduleCount: ARCHON_MODULES.length,
        onActiveModuleChange: handleActiveModuleChange,
        profile,
        responsive,
        progress,
      });
    },
    [reducedMotion, isDesktop, handleActiveModuleChange]
  );

  // Desktop (>= 1024px) & Motion Enabled: Pinned Cinematic Horizontal Composition
  if (isDesktop && !reducedMotion) {
    return (
      <SectionWrapper
        ref={sectionRef}
        id="engine"
        ariaLabelledBy="engine-heading"
        spacing="none"
        bordered={false}
        fullBleed
        className="relative bg-[var(--color-surface-deep)]"
      >
        <div
          ref={pinRef}
          className="relative h-[100dvh] min-h-[620px] w-full overflow-hidden bg-[var(--color-surface-deep)] flex flex-col justify-between"
        >
          {/* Environmental 03-five-dimensions.mp4 synchronized to horizontal scroll */}
          <div className="engine-backdrop-zoom absolute inset-0 pointer-events-none will-change-transform">
            <ArchonVideo
              sceneId="five-dimensions"
              playbackMode="scroll"
              priority="lazy"
              scrollProgressRef={scrollProgressRef}
              reducedMotion={false}
              ambient
              showControls={false}
              className="w-full h-full opacity-35"
            />
          </div>

          {/* Subtle Obsidian & Gold Architectural Vignette */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse 76% 58% at 50% 48%, rgba(250,205,104,0.06) 0%, rgba(11,11,13,0.72) 64%, rgba(9,9,9,0.96) 100%)',
            }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-obsidian via-obsidian/70 to-transparent pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-obsidian via-obsidian/75 to-transparent pointer-events-none"
          />

          {/* Top Header Area below fixed navigation */}
          <div
            className="relative z-20"
            style={{ paddingTop: 'calc(var(--header-height) + 1.25rem)' }}
          >
            <Container>
              <div className="flex items-end justify-between gap-8">
                <div className="space-y-3 max-w-2xl">
                  <SectionIndicator index="02" label="Five Processing Dimensions" />
                  <Heading as="h2" variant="h1" id="engine-heading" className="text-[clamp(1.75rem,3vw,2.65rem)]">
                    The ARCHON Mastering Engine
                  </Heading>
                </div>

                {/* Quick Module Stage Index (click to focus or inspect) */}
                <div
                  role="tablist"
                  aria-label="ARCHON mastering modules"
                  className="flex items-center gap-1.5 p-1 rounded-[var(--radius-md)] archon-surface-glass"
                >
                  {ARCHON_MODULES.map((mod, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <button
                        key={mod.key}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveIndex(idx)}
                        className={`px-3 py-1.5 rounded-[var(--radius-sm)] type-mono text-[11px] transition-all cursor-pointer ${
                          isActive
                            ? 'bg-gold/15 text-gold border border-[var(--border-metallic-gold)]'
                            : 'text-ink-secondary hover:text-ink-primary border border-transparent'
                        }`}
                      >
                        <span className={isActive ? 'text-gold mr-1.5' : 'text-ink-secondary/70 mr-1.5'}>
                          {mod.index}
                        </span>
                        <span>{mod.shortName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </Container>
          </div>

          {/* Center Cinematic 5-Panel Horizontal Composition */}
          <Container className="relative z-20 flex-1 flex items-center py-5">
            <div className="w-full flex items-stretch gap-3 xl:gap-4 h-[clamp(410px,57vh,530px)]">
              {ARCHON_MODULES.map((mod, idx) => (
                <DesktopModulePanel
                  key={mod.key}
                  module={mod}
                  isActive={idx === activeIndex}
                  onActivate={() => setActiveIndex(idx)}
                  onNavigate={() => scrollToSection(mod.sectionId)}
                />
              ))}
            </div>
          </Container>

          {/* Bottom Signal-Chain Progress Bar */}
          <div className="relative z-20 pb-5">
            <Container className="flex items-center justify-between gap-6">
              <div className="flex items-center gap-3 text-[11px] type-mono text-ink-secondary">
                <span className="text-gold">{ARCHON_MODULES[activeIndex].index} / 05</span>
                <span aria-hidden="true" className="text-ink-primary/20">·</span>
                <span className="text-ink-primary uppercase tracking-[0.14em]">
                  {ARCHON_MODULES[activeIndex].title}
                </span>
              </div>

              <button
                type="button"
                onClick={() => scrollToSection(ARCHON_MODULES[activeIndex].sectionId)}
                className="inline-flex items-center gap-1.5 text-[11px] type-mono text-gold hover:text-ink-primary transition-colors cursor-pointer"
              >
                <span>Jump to {ARCHON_MODULES[activeIndex].index} {ARCHON_MODULES[activeIndex].shortName} Section</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </Container>

            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-[2px] bg-white/[0.06] pointer-events-none"
            >
              <div className="engine-progress-fill h-full w-full bg-gradient-to-r from-cyan-signal via-gold to-amber will-change-transform" />
            </div>
          </div>
        </div>
      </SectionWrapper>
    );
  }

  // Mobile, Tablet (< 1024px) & Reduced-Motion: Accessible Vertical Sequence with All Five Panels
  return (
    <SectionWrapper
      ref={sectionRef}
      id="engine"
      ariaLabelledBy="engine-heading"
      spacing="lg"
      tone="deep"
    >
      <div ref={pinRef}>
        <div className="max-w-3xl space-y-5 mb-10">
          <SectionIndicator index="02" label="Five Processing Dimensions" />
          <Heading as="h2" variant="h1" id="engine-heading">
            The ARCHON Mastering Engine
          </Heading>
          <Text variant="body-lg">
            Five distinct mastering processors arranged in a unified left-to-right signal chain.
            Inspect each module below or navigate directly to its dedicated specification section.
          </Text>
        </div>

        {/* 03-five-dimensions.mp4 Reference Clip (poster-first / tap-to-play on mobile) */}
        <div className="mb-10 rounded-[var(--radius-lg)] overflow-hidden border border-[var(--border-subtle)] bg-obsidian">
          <ArchonVideo
            sceneId="five-dimensions"
            playbackMode="cinematic"
            reducedMotion={reducedMotion}
            showControls
            aspectRatio="16/9"
          />
        </div>

        {/* Compact Quick-Jump Index for Direct Module Navigation */}
        <nav
          aria-label="Jump to mastering module"
          className="flex flex-wrap items-center gap-2 mb-8 pb-6 border-b border-[var(--border-hairline)]"
        >
          {ARCHON_MODULES.map((mod) => (
            <button
              key={mod.key}
              type="button"
              onClick={() => scrollToSection(mod.sectionId)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[var(--radius-sm)] archon-surface-elevated hover:border-[var(--border-metallic-gold)] text-xs type-mono text-ink-secondary hover:text-gold transition-colors cursor-pointer"
            >
              <span className="text-gold">{mod.index}</span>
              <span className="text-ink-primary">{mod.shortName}</span>
            </button>
          ))}
        </nav>

        {/* Vertical Sequence of All Five Feature Panels (100% accessible product information) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {ARCHON_MODULES.map((mod) => (
            <article
              key={mod.key}
              className="engine-mobile-card rounded-[var(--radius-lg)] archon-surface-elevated border border-[var(--border-subtle)] hover:border-[var(--border-metallic-gold)] overflow-hidden flex flex-col justify-between transition-colors"
            >
              <div>
                {/* Header Strip */}
                <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="type-mono text-xs text-gold font-semibold shrink-0">
                      {mod.index}
                    </span>
                    <span aria-hidden="true" className="text-ink-primary/25">—</span>
                    <h3 className="font-display text-sm font-semibold uppercase tracking-[0.06em] text-ink-primary truncate">
                      {mod.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => scrollToSection(mod.sectionId)}
                    aria-label={`Jump to ${mod.title}`}
                    className="p-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] text-ink-secondary hover:text-gold hover:border-[var(--border-metallic-gold)] transition-colors cursor-pointer shrink-0"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Faithful Original Module Screenshot from Five-Module Collage */}
                <div className="p-3 bg-obsidian/80 border-b border-[var(--border-hairline)]">
                  <div className="aspect-[16/11] w-full rounded-[var(--radius-sm)] overflow-hidden border border-[var(--border-hairline)]">
                    <ModuleScreenshot moduleKey={mod.key} fit="meet" />
                  </div>
                </div>

                {/* Factual Description */}
                <div className="p-5 space-y-3">
                  <p className="text-sm text-ink-secondary leading-relaxed">{mod.summary}</p>
                  {mod.modes && mod.modes.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="type-mono text-[10px] text-ink-secondary uppercase tracking-[0.14em]">
                        Modes:
                      </span>
                      {mod.modes.map((mode) => (
                        <span
                          key={mode}
                          className="type-mono text-[11px] px-2 py-0.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] text-ink-primary bg-obsidian/60"
                        >
                          {mode}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Explore Module Action */}
              <div className="px-5 pb-5 pt-2">
                <Button
                  variant="gold-outline"
                  size="sm"
                  onClick={() => scrollToSection(mod.sectionId)}
                  className="w-full justify-between"
                >
                  <span>Explore {mod.title}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-gold" />
                </Button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </SectionWrapper>
  );
};

interface DesktopModulePanelProps {
  module: ModuleDefinition;
  isActive: boolean;
  onActivate: () => void;
  onNavigate: () => void;
}

const DesktopModulePanel: React.FC<DesktopModulePanelProps> = ({
  module,
  isActive,
  onActivate,
  onNavigate,
}) => {
  return (
    <article
      onClick={isActive ? undefined : onActivate}
      onKeyDown={
        isActive
          ? undefined
          : (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onActivate();
              }
            }
      }
      tabIndex={isActive ? undefined : 0}
      role={isActive ? undefined : 'button'}
      aria-label={isActive ? undefined : `Expand ${module.index} ${module.title} module preview`}
      className={`group relative rounded-[var(--radius-lg)] overflow-hidden flex flex-col justify-between transition-[flex-grow,border-color,box-shadow,background-color] duration-500 ease-out ${
        isActive
          ? 'flex-[3.25] archon-surface-elevated border border-[var(--border-metallic-gold)] shadow-[var(--glow-gold-subtle)]'
          : 'flex-[0.82] archon-surface-recessed border border-[var(--border-subtle)] hover:border-[var(--border-metallic)] cursor-pointer'
      }`}
    >
      {/* Top Gold Active Edge Illumination */}
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-[2px] transition-opacity duration-500 ${
          isActive
            ? 'opacity-100 bg-gradient-to-r from-transparent via-gold to-transparent'
            : 'opacity-0'
        }`}
      />

      {/* Panel Header */}
      <div className="relative z-10 px-4 xl:px-5 pt-4 pb-3 border-b border-[var(--border-hairline)] flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1.5">
            <span
              className={`type-mono text-xs font-semibold tracking-[0.14em] transition-colors ${
                isActive ? 'text-gold' : 'text-ink-secondary group-hover:text-gold'
              }`}
            >
              {module.index}
            </span>
            {isActive && (
              <span className="type-mono text-[10px] tracking-[0.18em] text-cyan-signal uppercase">
                Active Module
              </span>
            )}
          </div>
          <h3
            className={`font-display font-semibold uppercase tracking-[0.05em] leading-snug transition-colors ${
              isActive
                ? 'text-base xl:text-lg text-ink-primary'
                : 'text-xs text-ink-secondary group-hover:text-ink-primary line-clamp-2'
            }`}
          >
            {module.title}
          </h3>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onNavigate();
          }}
          aria-label={`Navigate directly to ${module.index} ${module.title}`}
          title={`Go to ${module.title}`}
          className={`p-1.5 rounded-[var(--radius-sm)] border transition-colors cursor-pointer shrink-0 ${
            isActive
              ? 'border-[var(--border-metallic-gold)] text-gold hover:bg-gold/15'
              : 'border-[var(--border-subtle)] text-ink-secondary hover:text-gold hover:border-[var(--border-metallic-gold)]'
          }`}
        >
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Center Module Screenshot (Faithful Crop from Five-Module Reference Collage) */}
      <div className="relative flex-1 min-h-0 p-3 xl:p-4 flex items-center justify-center bg-obsidian/70">
        <div
          className={`relative w-full h-full rounded-[var(--radius-md)] overflow-hidden border transition-all duration-500 ${
            isActive
              ? 'border-[var(--border-metallic)] opacity-100 scale-100'
              : 'border-[var(--border-hairline)] opacity-42 group-hover:opacity-68 scale-[0.98]'
          }`}
        >
          <ModuleScreenshot moduleKey={module.key} fit={isActive ? 'meet' : 'slice'} />
        </div>
      </div>

      {/* Bottom Metadata & Interaction Region */}
      <div className="relative z-10 px-4 xl:px-5 py-4 border-t border-[var(--border-hairline)] bg-elevated/90">
        {isActive ? (
          <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
            <div className="space-y-2 max-w-xl">
              <p className="text-xs xl:text-[13px] text-ink-primary/88 leading-relaxed">
                {module.summary}
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] type-mono text-ink-secondary">
                {module.modes && (
                  <span>
                    <span className="text-amber">Modes:</span> {module.modes.join(' · ')}
                  </span>
                )}
                <span>
                  <span className="text-cyan-signal">Controls:</span>{' '}
                  {module.observedControls.slice(0, 4).join(', ')}
                </span>
              </div>
            </div>

            <Button
              variant="gold-outline"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                onNavigate();
              }}
              className="shrink-0"
            >
              <span>Explore Module</span>
              <ArrowRight className="w-3.5 h-3.5 text-gold" />
            </Button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 text-[11px] type-mono text-ink-secondary group-hover:text-gold transition-colors">
            <span className="truncate">{module.shortName}</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </div>
        )}
      </div>
    </article>
  );
};
