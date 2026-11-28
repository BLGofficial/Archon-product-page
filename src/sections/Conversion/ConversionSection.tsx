import React, { useMemo, useRef } from 'react';
import { ExternalLink, Lock } from 'lucide-react';
import { useSectionAnimation } from '../../animations/engine';
import { buildConversionTimeline } from '../../animations/timelines/conversionTimeline';
import { ASSET_MANIFEST } from '../../config/assets';
import {
  OFFER_STATUS_PRESENTATION,
  PRODUCT_OFFER_CONFIG,
  ProductOfferConfig,
  isSafeCheckoutUrl,
} from '../../config/offer';
import { ARCHON_MODULES, PRODUCT_INFO } from '../../config/product';
import { WaitlistProvider, createHttpWaitlistProvider } from '../../services/waitlist';
import { Container } from '../../components/layout/Container';
import { SectionIndicator } from '../../components/navigation/SectionIndicator';
import { SurfaceCard } from '../../components/cards/SurfaceCard';
import { Button } from '../../components/buttons/Button';
import { ConversionEnergyCanvas } from './ConversionEnergyCanvas';
import { WaitlistForm } from './WaitlistForm';

interface ConversionSectionProps {
  reducedMotion: boolean;
  /** Optional override for commercial offer configuration (defaults to centralized PRODUCT_OFFER_CONFIG) */
  offerConfig?: ProductOfferConfig;
  /** Optional replaceable waitlist backend adapter */
  waitlistProvider?: WaitlistProvider;
}

export const ConversionSection: React.FC<ConversionSectionProps> = ({
  reducedMotion,
  offerConfig = PRODUCT_OFFER_CONFIG,
  waitlistProvider,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);

  const resolvedProvider = useMemo(
    () => waitlistProvider ?? createHttpWaitlistProvider(offerConfig.waitlistUrl),
    [waitlistProvider, offerConfig.waitlistUrl]
  );

  const presentation = OFFER_STATUS_PRESENTATION[offerConfig.productStatus];
  const hasCheckoutUrl = isSafeCheckoutUrl(offerConfig.purchaseUrl);

  const displayedPrice =
    offerConfig.price ??
    (offerConfig.productStatus === 'sold-out'
      ? 'Currently unavailable'
      : 'To be announced at launch');

  const displayedLicense =
    offerConfig.licenseDescription ??
    'Official licensing details will be published at launch.';

  useSectionAnimation(
    'conversion',
    sectionRef,
    ({ element, profile, camera }) => {
      if (reducedMotion || profile.reducedMotion) return;
      buildConversionTimeline({ sectionEl: element, profile, camera });
    },
    [reducedMotion]
  );

  return (
    <section
      ref={sectionRef}
      id="conversion"
      aria-labelledby="conversion-heading"
      className="relative overflow-hidden bg-[var(--color-surface-deep)] border-t border-[var(--border-metallic)] section-pad-lg"
    >
      {/* Subtle Final Ambient Energy Movement */}
      <ConversionEnergyCanvas reducedMotion={reducedMotion} />

      {/* Top & Bottom Obsidian Atmospheric Vignettes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-obsidian to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-obsidian to-transparent"
      />

      <Container className="relative z-10">
        <SectionIndicator
          index="11"
          label="Release & Availability"
          className="mb-10 lg:mb-14"
        />

        {/* 1. Cinematic ARCHON Wordmark & XYP3RN Tech Emblem Reveal */}
        <header className="conv-wordmark-reveal max-w-4xl mx-auto text-center space-y-5 mb-12 lg:mb-16">
          <div className="conv-wordmark-item inline-flex items-center gap-3.5 px-4 py-2 rounded-[var(--radius-sm)] archon-surface-recessed archon-border-gold">
            <img
              src={ASSET_MANIFEST.brand.emblem.src}
              srcSet={ASSET_MANIFEST.brand.emblem.srcSet}
              sizes="28px"
              width={28}
              height={27}
              loading="lazy"
              decoding="async"
              alt={ASSET_MANIFEST.brand.emblem.alt}
              referrerPolicy="no-referrer"
              className="w-7 h-7 object-contain"
            />
            <span className="h-4 w-px bg-[var(--border-metallic-gold)]" aria-hidden="true" />
            <span className="text-[11px] font-mono uppercase tracking-[0.22em] text-gold">
              {PRODUCT_INFO.brand}
            </span>
          </div>

          <div className="conv-wordmark-item space-y-2">
            <h2
              id="conversion-heading"
              className="font-display text-3xl sm:text-5xl lg:text-6xl font-semibold tracking-[0.2em] text-ink-primary uppercase"
            >
              {PRODUCT_INFO.name}
            </h2>
            <p className="font-display text-sm sm:text-base lg:text-lg tracking-[0.26em] uppercase text-gold">
              {PRODUCT_INFO.edition}
            </p>
          </div>

          <div className="conv-wordmark-item space-y-2 max-w-2xl mx-auto">
            <p className="text-xs sm:text-sm font-mono uppercase tracking-[0.16em] text-amber">
              {PRODUCT_INFO.category}
            </p>
            <p className="text-lg sm:text-xl lg:text-2xl text-ink-primary font-light tracking-tight">
              Professional mastering for your DAW.
            </p>
          </div>
        </header>

        {/* 2. Black-and-Gold Product Presentation + Commercial Offer Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left 7 Columns: Complete ARCHON Interface with Camera Pull-Back & Gold Illumination */}
          <div className="lg:col-span-7 conv-product-stage relative">
            {/* Ambient Metallic Gold Product Illumination */}
            <div
              aria-hidden="true"
              className="conv-gold-illumination pointer-events-none absolute -inset-6 sm:-inset-10 rounded-[var(--radius-lg)] bg-[radial-gradient(ellipse_at_50%_44%,rgba(250,205,104,0.20)_0%,rgba(217,164,65,0.08)_42%,rgba(0,200,216,0.03)_65%,transparent_78%)]"
            />

            {/* Complete Unmodified ARCHON Plugin Interface Centerpiece */}
            <figure className="conv-product-frame relative rounded-[var(--radius-md)] archon-surface-floating archon-gold-illuminated overflow-hidden">
              {/* Top Metallic Specular Sweep */}
              <div
                aria-hidden="true"
                className="conv-specular-sweep pointer-events-none absolute top-0 inset-x-0 h-[1px] z-20 bg-gradient-to-r from-transparent via-gold/95 to-transparent"
              />

              {/* Hardware Top Header Strip */}
              <div className="flex items-center justify-between gap-4 px-4 sm:px-5 py-3 bg-obsidian/90 border-b border-[var(--border-hairline)]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={ASSET_MANIFEST.brand.emblem.src}
                    srcSet={ASSET_MANIFEST.brand.emblem.srcSet}
                    sizes="20px"
                    width={20}
                    height={19}
                    loading="lazy"
                    decoding="async"
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="w-5 h-5 object-contain shrink-0"
                  />
                  <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-ink-primary truncate">
                    {PRODUCT_INFO.name} {PRODUCT_INFO.edition}
                  </span>
                </div>
                <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-gold shrink-0">
                  VST3
                </span>
              </div>

              {/* Exact Supplied Complete Plugin Screenshot */}
              <div className="bg-obsidian">
                <img
                  src={ASSET_MANIFEST.images.pluginMain.src}
                  srcSet={ASSET_MANIFEST.images.pluginMain.srcSet}
                  sizes="(max-width: 1024px) 92vw, 56vw"
                  width={ASSET_MANIFEST.images.pluginMain.width}
                  height={ASSET_MANIFEST.images.pluginMain.height}
                  alt={ASSET_MANIFEST.images.pluginMain.alt}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  decoding="async"
                  className="w-full h-auto block"
                />
              </div>

              {/* Verified Five-Module Architecture Strip */}
              <figcaption className="px-4 sm:px-5 py-3.5 bg-obsidian/95 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                  {ARCHON_MODULES.map((mod) => (
                    <span
                      key={mod.key}
                      className="text-[11px] font-mono tracking-wider text-ink-secondary"
                    >
                      <span className="text-gold/85 mr-1">{mod.index}</span>
                      {mod.shortName}
                    </span>
                  ))}
                </div>
                <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[var(--color-text-tertiary)]">
                  {PRODUCT_INFO.brand}
                </span>
              </figcaption>
            </figure>

            {/* Verified Architecture Summary Grid */}
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="archon-surface-elevated rounded-[var(--radius-sm)] px-4 py-3.5">
                <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-amber">
                  Format
                </p>
                <p className="mt-1 text-xs font-medium text-ink-primary">
                  VST3 Mastering Plugin
                </p>
              </div>
              <div className="archon-surface-elevated rounded-[var(--radius-sm)] px-4 py-3.5">
                <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-amber">
                  Signal Chain
                </p>
                <p className="mt-1 text-xs font-medium text-ink-primary">
                  5 Integrated Modules
                </p>
              </div>
              <div className="archon-surface-elevated rounded-[var(--radius-sm)] px-4 py-3.5">
                <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-amber">
                  Metering
                </p>
                <p className="mt-1 text-xs font-medium text-ink-primary">
                  LUFS, True Peak &amp; GR
                </p>
              </div>
            </div>
          </div>

          {/* Right 5 Columns: Commercial Offer & Conditional Conversion Panel */}
          <div className="lg:col-span-5 conv-offer-panel">
            <SurfaceCard
              surface="floating"
              padding="lg"
              illuminated
              className="space-y-6"
            >
              {/* Offer Header */}
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 pb-4 border-b border-[var(--border-hairline)]">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={ASSET_MANIFEST.brand.emblem.src}
                      srcSet={ASSET_MANIFEST.brand.emblem.srcSet}
                      sizes="36px"
                      width={36}
                      height={35}
                      loading="lazy"
                      decoding="async"
                      alt={ASSET_MANIFEST.brand.emblem.alt}
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 object-contain shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-display font-medium tracking-[0.12em] uppercase text-ink-primary">
                        {PRODUCT_INFO.name}
                      </p>
                      <p className="text-xs text-ink-secondary truncate">
                        {PRODUCT_INFO.edition} · {PRODUCT_INFO.brand}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Release Status Line */}
                <div className="flex items-center justify-between gap-3">
                  <span
                    className={`inline-block px-2.5 py-1 rounded-[var(--radius-xs)] text-[11px] font-mono uppercase tracking-[0.14em] border ${
                      offerConfig.productStatus === 'available'
                        ? 'text-gold border-[var(--border-metallic-gold)] bg-[var(--tint-gold-subtle)]'
                        : offerConfig.productStatus === 'sold-out'
                          ? 'text-signal-alert border-signal-alert/40 bg-signal-alert/[0.08]'
                          : 'text-gold border-[var(--border-metallic-gold)] bg-obsidian/70'
                    }`}
                  >
                    {presentation.badgeLabel}
                  </span>
                  <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--color-text-tertiary)]">
                    VST3
                  </span>
                </div>

                <div className="space-y-2">
                  <h3 className="text-xl sm:text-2xl font-display font-medium tracking-tight text-ink-primary">
                    {presentation.headline}
                  </h3>
                  <p className="text-sm leading-relaxed text-ink-secondary">
                    {presentation.subcopy}
                  </p>
                </div>
              </div>

              {/* Centralized Offer Metadata (Never Fabricated) */}
              <dl className="conv-cta-entrance archon-surface-recessed rounded-[var(--radius-sm)] divide-y divide-[var(--border-hairline)]">
                <div className="px-4 py-3 flex items-baseline justify-between gap-4">
                  <dt className="text-[11px] font-mono uppercase tracking-[0.14em] text-ink-secondary">
                    Price
                  </dt>
                  <dd
                    className={`text-sm font-mono text-right ${
                      offerConfig.price ? 'text-gold font-semibold' : 'text-ink-primary/80'
                    }`}
                  >
                    {displayedPrice}
                  </dd>
                </div>
                <div className="px-4 py-3 flex items-baseline justify-between gap-4">
                  <dt className="text-[11px] font-mono uppercase tracking-[0.14em] text-ink-secondary">
                    Plugin Format
                  </dt>
                  <dd className="text-sm font-mono text-ink-primary text-right">
                    VST3
                  </dd>
                </div>
                <div className="px-4 py-3 space-y-1">
                  <dt className="text-[11px] font-mono uppercase tracking-[0.14em] text-ink-secondary">
                    License Information
                  </dt>
                  <dd className="text-xs leading-relaxed text-ink-primary/85">
                    {displayedLicense}
                  </dd>
                </div>
              </dl>

              {/* Conditional Commercial Action Block */}
              <div className="conv-cta-entrance">
                {offerConfig.productStatus === 'coming-soon' && (
                  <WaitlistForm
                    provider={resolvedProvider}
                    ctaLabel={presentation.ctaLabel}
                  />
                )}

                {offerConfig.productStatus === 'available' && (
                  <div className="space-y-4">
                    {hasCheckoutUrl ? (
                      <a
                        href={offerConfig.purchaseUrl as string}
                        rel="noopener noreferrer"
                        className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-sm)] archon-gold-fill text-obsidian font-semibold shadow-[var(--glow-gold-subtle)] hover:brightness-110 active:scale-[0.985] px-7 py-3.5 text-sm min-h-[48px] tracking-[0.12em] uppercase transition-all duration-150"
                      >
                        <span>{presentation.ctaLabel}</span>
                        <ExternalLink className="w-4 h-4" aria-hidden="true" />
                      </a>
                    ) : (
                      <div className="space-y-3">
                        <Button
                          type="button"
                          variant="primary"
                          size="lg"
                          fullWidth
                          disabled
                          className="tracking-[0.12em] uppercase"
                        >
                          <Lock className="w-4 h-4" aria-hidden="true" />
                          <span>{presentation.ctaLabel}</span>
                        </Button>
                        <p
                          role="status"
                          className="text-xs leading-relaxed text-ink-secondary archon-surface-recessed rounded-[var(--radius-sm)] px-4 py-3"
                        >
                          Official checkout URL is not configured yet. Connect a verified{' '}
                          <span className="font-mono text-ink-primary">purchaseUrl</span> in the
                          product offer configuration to enable purchasing.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {offerConfig.productStatus === 'sold-out' && (
                  <div className="space-y-5">
                    <Button
                      type="button"
                      variant="secondary"
                      size="lg"
                      fullWidth
                      disabled
                      className="tracking-[0.12em] uppercase"
                    >
                      <Lock className="w-4 h-4" aria-hidden="true" />
                      <span>{presentation.ctaLabel}</span>
                    </Button>

                    <div className="pt-4 border-t border-[var(--border-hairline)]">
                      <WaitlistForm
                        provider={resolvedProvider}
                        ctaLabel="GET NOTIFIED"
                        heading="Request notification if future availability opens"
                      />
                    </div>
                  </div>
                )}
              </div>
            </SurfaceCard>
          </div>
        </div>
      </Container>
    </section>
  );
};
