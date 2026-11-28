import React, { Suspense, lazy, useRef, useState } from 'react';
import { ArrowDown, Play } from 'lucide-react';
import { ASSET_MANIFEST } from '../../config/assets';
import { PRODUCT_INFO } from '../../config/product';
import { gsap } from '../../animations/gsap/config';
import { useMotionProfile, useSectionAnimation } from '../../animations/engine';
import { scrollToSection } from '../../animations/hooks/useSmoothScroll';
import {
  buildHeroEntranceTimeline,
  buildHeroScrollTransition,
} from '../../animations/timelines/heroTimeline';
import { SectionWrapper } from '../../components/layout/SectionWrapper';
import { Container } from '../../components/layout/Container';
import { Heading, Text } from '../../components/typography/Typography';
import { Button } from '../../components/buttons/Button';
import { ArchonVideo } from '../../components/video/ArchonVideo';

const RevealFilmModal = lazy(() =>
  import('../../components/video/RevealFilmModal').then((m) => ({ default: m.RevealFilmModal }))
);

interface HeroSectionProps {
  reducedMotion: boolean;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ reducedMotion }) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const pinRef = useRef<HTMLDivElement | null>(null);
  const [revealFilmOpen, setRevealFilmOpen] = useState(false);
  const motionProfile = useMotionProfile();
  const isMobileTier = motionProfile.tier === 'mobile';
  const isCompactLandscape = motionProfile.isCompactLandscape;

  useSectionAnimation(
    'hero',
    sectionRef,
    ({ element, profile, responsive, progress }) => {
      const pinEl = pinRef.current;
      if (!pinEl) return;

      if (reducedMotion || profile.reducedMotion) {
        gsap.set('.hero-curtain', { opacity: 0 });
        gsap.set('.hero-next-bridge', { opacity: 0 });
        return;
      }

      buildHeroEntranceTimeline(profile);
      buildHeroScrollTransition({
        sectionEl: element,
        pinEl,
        profile,
        responsive,
        progress,
      });
    },
    [reducedMotion]
  );

  return (
    <>
      <SectionWrapper
        ref={sectionRef}
        id="hero"
        ariaLabelledBy="hero-heading"
        spacing="none"
        bordered={false}
        fullBleed
        className="relative bg-obsidian"
      >
        <div
          ref={pinRef}
          className={`relative w-full flex flex-col justify-between overflow-hidden bg-obsidian ${
            isCompactLandscape ? 'min-h-[100dvh]' : 'min-h-[100svh]'
          }`}
        >
          {/* Step 1: Initial Obsidian Black Curtain (fades cleanly on entrance) */}
          <div
            aria-hidden="true"
            className="hero-curtain absolute inset-0 z-30 bg-obsidian pointer-events-none"
            style={reducedMotion ? { opacity: 0 } : undefined}
          />

          {/* Step 2: 01-chamber.mp4 Environmental Video Foundation (Desktop & Tablet; lightweight illumination on Mobile) */}
          <div className="hero-chamber-layer absolute inset-0 pointer-events-none will-change-transform">
            <div className="hero-chamber-zoom w-full h-full will-change-transform">
              {!isMobileTier ? (
                <ArchonVideo
                  sceneId="chamber"
                  playbackMode="cinematic"
                  priority="eager"
                  reducedMotion={reducedMotion}
                  ambient
                  showControls={false}
                  className="w-full h-full opacity-82"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="w-full h-full"
                  style={{
                    background:
                      'radial-gradient(ellipse 84% 58% at 50% 34%, rgba(217,164,65,0.16) 0%, rgba(23,23,23,0.45) 42%, rgba(9,9,9,1) 82%)',
                  }}
                />
              )}
            </div>

            {/* Step 3: Engineered Golden Environmental Illumination */}
            <div aria-hidden="true" className="hero-illumination-scroll absolute inset-0 will-change-transform">
              <div
                className="hero-illumination absolute inset-0 will-change-transform"
                style={{
                  background:
                    'radial-gradient(ellipse 56% 48% at 50% 42%, rgba(250,205,104,0.16) 0%, rgba(217,164,65,0.07) 34%, rgba(9,9,9,0) 70%)',
                }}
              />
            </div>

            {/* Scroll Transition Atmospheric Handoff toward 02 Sound Matter */}
            <div
              aria-hidden="true"
              className="hero-matter-glow absolute inset-0 opacity-0 will-change-transform"
              style={{
                background:
                  'radial-gradient(ellipse 68% 42% at 50% 100%, rgba(0,200,216,0.16) 0%, rgba(217,164,65,0.08) 42%, rgba(9,9,9,0) 78%)',
              }}
            />

            {/* Measured Contrast Vignette & Floor Scrim */}
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 76% 68% at 50% 44%, rgba(9,9,9,0.16) 0%, rgba(9,9,9,0.68) 68%, rgba(9,9,9,0.97) 100%)',
              }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-obsidian via-obsidian/75 to-transparent"
            />
          </div>

          {/* Top Safe Offset below Fixed Minimal Navigation */}
          <div aria-hidden="true" style={{ height: 'var(--header-height)' }} />

          {/* Center Native HTML Editorial Hero Stack */}
          <Container
            className={`relative z-10 flex flex-col items-center text-center ${
              isCompactLandscape ? 'py-5' : 'py-8 sm:py-16'
            }`}
          >
            <div className="hero-foreground-stack flex flex-col items-center w-full will-change-transform">
              {/* XYP3RN Metallic Gold Emblem */}
              <div className={`hero-emblem ${isCompactLandscape ? 'mb-3' : 'mb-5 sm:mb-7'}`}>
                <img
                  src={ASSET_MANIFEST.brand.emblem.src}
                  srcSet={ASSET_MANIFEST.brand.emblem.srcSet}
                  sizes={ASSET_MANIFEST.brand.emblem.sizes}
                  width={80}
                  height={77}
                  fetchPriority="high"
                  decoding="async"
                  alt={ASSET_MANIFEST.brand.emblem.alt}
                  referrerPolicy="no-referrer"
                  className={`${
                    isCompactLandscape ? 'w-11 h-11' : 'w-14 h-14 sm:w-20 sm:h-20'
                  } object-contain drop-shadow-[0_0_24px_rgba(250,205,104,0.22)]`}
                />
              </div>

              {/* XYP3RN TECH Identity */}
              <div
                className={`hero-identity flex items-center justify-center gap-3 text-[11px] sm:text-xs tracking-[0.26em] text-amber font-medium ${
                  isCompactLandscape ? 'mb-2' : 'mb-3 sm:mb-4'
                }`}
              >
                <span>XYP3RN TECH</span>
                <span aria-hidden="true" className="text-ink-primary/25">·</span>
                <span className="text-ink-secondary tracking-[0.2em]">VST3</span>
              </div>

              {/* Step 4: ARCHON Wordmark inside Controlled Vertical Clip Mask */}
              <div className="overflow-hidden py-1">
                <Heading
                  as="h1"
                  variant="hero"
                  id="hero-heading"
                  className="hero-wordmark-mask will-change-transform"
                >
                  {PRODUCT_INFO.name}
                </Heading>
              </div>

              {/* Step 5: MASTERING EDITION Subtitle inside Controlled Mask */}
              <div className={`overflow-hidden ${isCompactLandscape ? 'mt-1.5' : 'mt-2.5 sm:mt-3'}`}>
                <p className="hero-subtitle-mask font-display text-xs sm:text-base md:text-lg tracking-[0.28em] sm:tracking-[0.34em] text-gold font-medium will-change-transform">
                  MASTERING EDITION
                </p>
              </div>

              {/* Concise Native Product Statement */}
              <Text
                variant="body-lg"
                className={`hero-identity max-w-xl text-center ${
                  isCompactLandscape ? 'mt-3 text-sm' : 'mt-5 sm:mt-6'
                }`}
              >
                {PRODUCT_INFO.tagline}. Five integrated mastering processors engineered
                within one precision acoustic interface.
              </Text>

              {/* Step 6: Primary CTA + Secondary Exploration / 06 Final Reveal CTA */}
              <div
                className={`hero-cta-group flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-4 w-full max-w-sm sm:max-w-none sm:w-auto ${
                  isCompactLandscape ? 'mt-5' : 'mt-8 sm:mt-10'
                }`}
              >
                <Button
                  variant="primary"
                  size="lg"
                  onClick={() => scrollToSection('complete-engine')}
                  className="w-full sm:w-auto"
                >
                  Explore ARCHON
                </Button>

                <Button
                  variant="gold-outline"
                  size="lg"
                  onClick={() => setRevealFilmOpen(true)}
                  className="w-full sm:w-auto"
                >
                  <Play className="w-3.5 h-3.5 text-gold fill-gold" />
                  <span>Watch Final Reveal</span>
                </Button>
              </div>

              {/* Mobile-Recomposed Immediate Product Proof: Actual Complete ARCHON Interface Screenshot */}
              {isMobileTier && !isCompactLandscape && (
                <figure className="mt-8 w-full max-w-md md:hidden rounded-[var(--radius-md)] archon-surface-floating border border-[var(--border-metallic-gold)] overflow-hidden shadow-[var(--shadow-deep)] text-left">
                  <div className="px-3.5 py-2 border-b border-[var(--border-hairline)] bg-obsidian/90 flex items-center justify-between gap-2">
                    <span className="type-mono text-[10px] tracking-[0.14em] text-gold uppercase truncate">
                      ARCHON · VST3 Interface
                    </span>
                    <span className="type-mono text-[10px] text-ink-secondary shrink-0">
                      5 Modules
                    </span>
                  </div>
                  <div className="bg-obsidian p-1.5">
                    <img
                      src={ASSET_MANIFEST.images.pluginMain.src}
                      srcSet={ASSET_MANIFEST.images.pluginMain.srcSet}
                      sizes="(max-width: 767px) 92vw, 448px"
                      width={ASSET_MANIFEST.images.pluginMain.width}
                      height={ASSET_MANIFEST.images.pluginMain.height}
                      fetchPriority="high"
                      decoding="async"
                      alt={ASSET_MANIFEST.images.pluginMain.alt}
                      referrerPolicy="no-referrer"
                      className="w-full h-auto block rounded-[2px]"
                    />
                  </div>
                </figure>
              )}
            </div>
          </Container>

          {/* Bottom Stage: Step 7 Scroll Indicator & Pinned Next-Section Bridge */}
          <div className={`relative z-10 ${isCompactLandscape ? 'pb-4' : 'pb-6 sm:pb-10'}`}>
            {/* Scroll Indicator (fades cleanly as pinned scrub begins) */}
            <div className="hero-scroll-cue-exit will-change-transform">
              <div className="hero-scroll-cue flex flex-col items-center gap-2.5">
                <span className="type-mono text-[10px] tracking-[0.24em] text-ink-secondary">
                  SCROLL TO ENTER
                </span>
                <button
                  type="button"
                  onClick={() => scrollToSection('manifesto')}
                  aria-label="Scroll to Sound Becomes Matter"
                  className="group flex flex-col items-center gap-1.5 cursor-pointer"
                >
                  <span
                    aria-hidden="true"
                    className="block w-[1px] h-7 bg-gradient-to-b from-gold/80 to-transparent"
                  />
                  <ArrowDown className="w-3.5 h-3.5 text-ink-secondary group-hover:text-gold transition-colors" />
                </button>
              </div>
            </div>

            {/* Scrubbed Handoff Bridge into 02 Sound Matter */}
            <div
              aria-hidden="true"
              className="hero-next-bridge pointer-events-none opacity-0 absolute inset-x-0 bottom-10 flex flex-col items-center text-center px-5"
            >
              <span className="type-mono text-[11px] tracking-[0.22em] text-cyan-signal">
                01 · SOUND BECOMES MATTER
              </span>
              <div className="archon-hairline w-40 mt-3" />
            </div>
          </div>
        </div>
      </SectionWrapper>

      {/* 06-final-reveal.mp4 Cinema Lightbox (Dynamically Loaded On Demand) */}
      {revealFilmOpen && (
        <Suspense fallback={null}>
          <RevealFilmModal open={revealFilmOpen} onClose={() => setRevealFilmOpen(false)} />
        </Suspense>
      )}
    </>
  );
};
