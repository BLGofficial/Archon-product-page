import React, { useRef } from 'react';
import { ArrowDownRight } from 'lucide-react';
import { ARCHON_MODULES } from '../../config/product';
import { useMotionProfile, useSectionAnimation } from '../../animations/engine';
import { scrollToSection } from '../../animations/hooks/useSmoothScroll';
import { buildManifestoScrollTimeline } from '../../animations/timelines/manifestoTimeline';
import { SectionWrapper } from '../../components/layout/SectionWrapper';
import { Container } from '../../components/layout/Container';
import { SectionIndicator } from '../../components/navigation/SectionIndicator';
import { Heading, Text } from '../../components/typography/Typography';
import { ArchonVideo } from '../../components/video/ArchonVideo';
import { FrequencyMatterCanvas } from '../../visualizers/FrequencyMatter/FrequencyMatterCanvas';

interface ManifestoSectionProps {
  reducedMotion: boolean;
}

const MANIFESTO_COPY = {
  conceptLabel: 'Sound Becomes Matter',
  conceptSubtitle: 'Precision transforms sound into an organized sonic structure.',
  primaryStatement: 'BEYOND THE SIGNAL.',
  supportingLineOne: 'Precision is not an accident.',
  supportingLineTwo: 'It is engineered.',
  positioningStatement:
    'ARCHON Mastering Edition brings your mastering workflow into one unified instrument.',
} as const;

export const ManifestoSection: React.FC<ManifestoSectionProps> = ({ reducedMotion }) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const pinRef = useRef<HTMLDivElement | null>(null);
  const scrollProgressRef = useRef<number>(0);
  const motionProfile = useMotionProfile();
  const isDesktop = motionProfile.tier !== 'mobile';

  useSectionAnimation(
    'manifesto',
    sectionRef,
    ({ element, profile, responsive, progress }) => {
      if (reducedMotion || profile.reducedMotion) return;
      const pinEl = pinRef.current;
      if (!pinEl) return;

      buildManifestoScrollTimeline({
        sectionEl: element,
        pinEl,
        progressRef: scrollProgressRef,
        profile,
        responsive,
        progress,
      });
    },
    [reducedMotion, isDesktop]
  );

  // Poster-based reduced-motion alternative (static frequency structure + immediate legibility)
  if (reducedMotion) {
    return (
      <SectionWrapper
        id="manifesto"
        ariaLabelledBy="manifesto-heading"
        spacing="lg"
        tone="obsidian"
        className="relative overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 64% 52% at 24% 38%, rgba(0,200,216,0.12) 0%, rgba(9,9,9,0) 68%), radial-gradient(ellipse 58% 46% at 76% 62%, rgba(250,205,104,0.12) 0%, rgba(9,9,9,0) 70%)',
          }}
        />

        <div className="relative z-10 space-y-12">
          <div className="space-y-4">
            <SectionIndicator index="01" label={MANIFESTO_COPY.conceptLabel} />
            <p className="type-mono text-[11px] tracking-[0.18em] text-cyan-signal">
              {MANIFESTO_COPY.conceptSubtitle}
            </p>
          </div>

          <div className="space-y-8 max-w-4xl">
            <Heading as="h2" variant="hero" id="manifesto-heading">
              {MANIFESTO_COPY.primaryStatement}
            </Heading>

            <div className="archon-hairline max-w-md" />

            <p className="font-display text-2xl sm:text-3xl md:text-4xl font-medium tracking-[-0.02em] leading-[1.18] text-ink-primary">
              {MANIFESTO_COPY.supportingLineOne}{' '}
              <span className="text-gold">{MANIFESTO_COPY.supportingLineTwo}</span>
            </p>

            <Text variant="body-lg" className="max-w-2xl text-ink-primary/85">
              {MANIFESTO_COPY.positioningStatement}
            </Text>
          </div>

          {/* Static calibrated frequency poster */}
          <div className="relative h-56 sm:h-72 rounded-[var(--radius-lg)] archon-surface-recessed border border-[var(--border-subtle)] overflow-hidden">
            <FrequencyMatterCanvas
              progressRef={scrollProgressRef}
              reducedMotion
              staticProgress={0.68}
            />
            <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between text-[10px] type-mono text-ink-secondary">
              <span>02 · SOUND MATTER — STATIC FREQUENCY STRUCTURE</span>
              <span className="text-gold">FIVE PROCESSING DIMENSIONS</span>
            </div>
          </div>

          <DimensionsBridgeRow />
        </div>
      </SectionWrapper>
    );
  }

  // Mobile-specific unpinned editorial layout (< 768px)
  if (!isDesktop) {
    return (
      <SectionWrapper
        ref={sectionRef}
        id="manifesto"
        ariaLabelledBy="manifesto-heading"
        spacing="lg"
        tone="obsidian"
        className="relative overflow-hidden"
      >
        <div ref={pinRef} className="relative z-10 space-y-10">
          {/* Subtle atmospheric cyan/gold background lighting */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-6 -top-12 h-96 opacity-80"
            style={{
              background:
                'radial-gradient(ellipse 80% 58% at 20% 25%, rgba(0,200,216,0.14) 0%, rgba(9,9,9,0) 70%), radial-gradient(ellipse 75% 55% at 85% 65%, rgba(250,205,104,0.12) 0%, rgba(9,9,9,0) 72%)',
            }}
          />

          <div className="manifesto-mobile-reveal relative space-y-4">
            <SectionIndicator index="01" label={MANIFESTO_COPY.conceptLabel} />
            <h2
              id="manifesto-heading"
              className="font-display font-semibold tracking-[-0.025em] leading-[1.04] text-ink-primary text-[clamp(2.15rem,10.5vw,3.1rem)]"
            >
              {MANIFESTO_COPY.primaryStatement}
            </h2>
            <p className="text-sm text-ink-secondary leading-relaxed max-w-md">
              {MANIFESTO_COPY.conceptSubtitle}
            </p>
          </div>

          {/* Mobile-friendly 02-sound-matter frame with tap-to-play & subtle frequency overlay */}
          <div className="manifesto-mobile-reveal relative rounded-[var(--radius-lg)] overflow-hidden border border-[var(--border-subtle)] bg-obsidian">
            <ArchonVideo
              sceneId="sound-matter"
              playbackMode="cinematic"
              reducedMotion={false}
              showControls
              aspectRatio="16/10"
            />
            <div className="pointer-events-none absolute inset-0 opacity-65">
              <FrequencyMatterCanvas
                progressRef={scrollProgressRef}
                reducedMotion
                staticProgress={0.55}
              />
            </div>
          </div>

          <div className="manifesto-mobile-reveal space-y-5">
            <p className="font-display text-[clamp(1.4rem,6.4vw,1.95rem)] font-medium leading-[1.2] tracking-[-0.02em] text-ink-primary">
              {MANIFESTO_COPY.supportingLineOne}{' '}
              <span className="text-gold">{MANIFESTO_COPY.supportingLineTwo}</span>
            </p>
            <div className="archon-hairline w-28" />
            <p className="text-[1.05rem] leading-relaxed text-ink-primary/85">
              {MANIFESTO_COPY.positioningStatement}
            </p>
          </div>

          <div className="manifesto-mobile-reveal pt-2">
            <DimensionsBridgeRow />
          </div>
        </div>
      </SectionWrapper>
    );
  }

  // Desktop & Tablet (>= 768px): Full-screen pinned scroll-scrubbed cinematic experience
  return (
    <SectionWrapper
      ref={sectionRef}
      id="manifesto"
      ariaLabelledBy="manifesto-heading"
      spacing="none"
      bordered={false}
      fullBleed
      className="relative bg-obsidian"
    >
      <div
        ref={pinRef}
        className="relative h-[100dvh] min-h-[580px] w-full overflow-hidden bg-obsidian flex flex-col justify-between"
      >
        {/* Background Layer 1: Scroll-Controlled 02-sound-matter.mp4 with Camera Progression */}
        <div className="manifesto-camera-layer absolute inset-0 pointer-events-none will-change-transform">
          <ArchonVideo
            sceneId="sound-matter"
            playbackMode="scroll"
            priority="lazy"
            scrollProgressRef={scrollProgressRef}
            reducedMotion={false}
            ambient
            showControls={false}
            className="w-full h-full opacity-75"
          />
        </div>

        {/* Background Layer 2: Generated Scroll-Synchronized Frequency Visualization */}
        <div className="manifesto-canvas-layer absolute inset-0 pointer-events-none will-change-transform">
          <FrequencyMatterCanvas progressRef={scrollProgressRef} reducedMotion={false} />
        </div>

        {/* Subtle Cyan & Gold Environmental Illumination */}
        <div
          aria-hidden="true"
          className="manifesto-cyan-glow absolute inset-0 pointer-events-none will-change-transform"
          style={{
            background:
              'radial-gradient(ellipse 54% 44% at 28% 50%, rgba(0,200,216,0.16) 0%, rgba(0,200,216,0.04) 42%, rgba(9,9,9,0) 72%)',
          }}
        />
        <div
          aria-hidden="true"
          className="manifesto-gold-glow absolute inset-0 pointer-events-none will-change-transform"
          style={{
            background:
              'radial-gradient(ellipse 56% 46% at 72% 52%, rgba(250,205,104,0.16) 0%, rgba(217,164,65,0.06) 40%, rgba(9,9,9,0) 74%)',
          }}
        />

        {/* Measured Contrast Scrims (Preserves crisp typography & seamless vertical section transitions) */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 74% 64% at 50% 50%, rgba(9,9,9,0.22) 0%, rgba(9,9,9,0.68) 70%, rgba(9,9,9,0.95) 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-obsidian via-obsidian/60 to-transparent pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-obsidian via-obsidian/75 to-transparent pointer-events-none"
        />

        {/* Top Bar inside Fixed Header Safe Area */}
        <div
          className="relative z-20"
          style={{ paddingTop: 'calc(var(--header-height) + 1.5rem)' }}
        >
          <Container className="flex items-center justify-between gap-6">
            <SectionIndicator index="01" label={MANIFESTO_COPY.conceptLabel} />
            <span className="hidden lg:inline-block type-mono text-[11px] tracking-[0.2em] text-ink-secondary">
              02 · SOUND MATTER
            </span>
          </Container>
        </div>

        {/* Center Multi-State Typography Stage */}
        <Container className="relative z-20 flex-1 flex items-center justify-center">
          <div className="relative w-full max-w-5xl min-h-[260px] flex items-center justify-center text-center">
            {/* State 1: Primary Statement — BEYOND THE SIGNAL. */}
            <div className="manifesto-stage-1 absolute inset-0 flex flex-col items-center justify-center will-change-transform">
              <span className="type-mono text-[11px] tracking-[0.24em] text-cyan-signal mb-5">
                SOUND BECOMES MATTER
              </span>
              <div className="overflow-hidden py-1">
                <Heading
                  as="h2"
                  variant="hero"
                  id="manifesto-heading"
                  className="manifesto-stage-1-mask will-change-transform"
                >
                  {MANIFESTO_COPY.primaryStatement}
                </Heading>
              </div>
              <Text variant="body-lg" className="mt-6 max-w-xl text-center">
                {MANIFESTO_COPY.conceptSubtitle}
              </Text>
            </div>

            {/* State 2: Supporting Statement — Precision is not an accident. It is engineered. */}
            <div className="manifesto-stage-2 absolute inset-0 flex flex-col items-center justify-center opacity-0 will-change-transform">
              <span className="type-mono text-[11px] tracking-[0.24em] text-amber mb-5">
                SONIC ARCHITECTURE
              </span>
              <p className="font-display font-medium tracking-[-0.025em] leading-[1.12] text-ink-primary text-[clamp(2rem,4.6vw,4rem)] max-w-4xl">
                {MANIFESTO_COPY.supportingLineOne}
              </p>
              <p className="font-display font-semibold tracking-[-0.02em] leading-[1.15] text-gold text-[clamp(2rem,4.6vw,4rem)] mt-2">
                {MANIFESTO_COPY.supportingLineTwo}
              </p>
              <div className="archon-hairline w-48 mt-7" />
            </div>

            {/* State 3: Product Positioning Statement */}
            <div className="manifesto-stage-3 absolute inset-0 flex flex-col items-center justify-center opacity-0 will-change-transform">
              <span className="type-mono text-[11px] tracking-[0.24em] text-gold mb-5">
                XYP3RN TECH · MASTERING EDITION
              </span>
              <p className="font-display font-medium tracking-[-0.02em] leading-[1.2] text-ink-primary text-[clamp(1.6rem,3.4vw,2.85rem)] max-w-4xl">
                {MANIFESTO_COPY.positioningStatement}
              </p>
            </div>
          </div>
        </Container>

        {/* Bottom Stage: Camera Progression Bridge into Five Processing Dimensions */}
        <div className="relative z-20 pb-8 sm:pb-10">
          <Container>
            <div className="manifesto-dimensions-rail opacity-0 will-change-transform">
              <DimensionsBridgeRow />
            </div>
          </Container>

          {/* Subtle Precision Scroll Progress Hairline */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-[2px] bg-white/[0.06] pointer-events-none"
          >
            <div className="manifesto-progress-bar h-full w-full bg-gradient-to-r from-cyan-signal via-gold to-amber will-change-transform" />
          </div>
        </div>
      </div>
    </SectionWrapper>
  );
};

/**
 * Architectural bridge strip linking the end of Sound Becomes Matter directly
 * into Section 02 — Five Processing Dimensions (EQ, Dynamics, Harmonics, Stereo, Limiter).
 */
const DimensionsBridgeRow: React.FC = () => {
  return (
    <div className="rounded-[var(--radius-md)] archon-surface-glass px-4 py-3.5 sm:px-5 sm:py-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3 shrink-0">
          <span className="type-mono text-[10px] tracking-[0.22em] text-cyan-signal">
            NEXT · 02
          </span>
          <span className="text-xs font-display tracking-[0.12em] text-ink-primary">
            FIVE PROCESSING DIMENSIONS
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {ARCHON_MODULES.map((mod) => (
            <button
              key={mod.key}
              type="button"
              onClick={() => scrollToSection(mod.sectionId)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-obsidian/70 hover:border-[var(--border-metallic-gold)] text-[11px] type-mono text-ink-secondary hover:text-gold transition-colors cursor-pointer"
            >
              <span className="text-gold">{mod.index}</span>
              <span className="text-ink-primary">{mod.shortName}</span>
            </button>
          ))}

          <button
            type="button"
            onClick={() => scrollToSection('engine')}
            aria-label="Continue to Five Processing Dimensions"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[var(--radius-sm)] border border-[var(--border-metallic-gold)] bg-gold/10 text-[11px] type-mono text-gold hover:bg-gold/18 transition-colors cursor-pointer"
          >
            <span>Overview</span>
            <ArrowDownRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
