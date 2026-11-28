import React, { useRef } from 'react';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import { useSectionAnimation } from '../../animations/engine';
import { buildFooterTimeline } from '../../animations/timelines/footerTimeline';
import { scrollToSection } from '../../animations/hooks/useSmoothScroll';
import { ASSET_MANIFEST } from '../../config/assets';
import {
  FOOTER_CONFIG,
  FooterConfig,
  getFooterAvailabilitySummary,
  isSafeFooterUrl,
} from '../../config/footer';
import { PRODUCT_OFFER_CONFIG, ProductOfferStatus } from '../../config/offer';
import { Container } from '../../components/layout/Container';

interface FooterSectionProps {
  reducedMotion?: boolean;
  config?: FooterConfig;
  productStatus?: ProductOfferStatus;
}

export const FooterSection: React.FC<FooterSectionProps> = ({
  reducedMotion = false,
  config = FOOTER_CONFIG,
  productStatus = PRODUCT_OFFER_CONFIG.productStatus,
}) => {
  const footerRef = useRef<HTMLElement | null>(null);
  const availability = getFooterAvailabilitySummary(productStatus);

  const currentYear = new Date().getFullYear();
  const yearRange =
    currentYear > config.copyrightStartYear
      ? `${config.copyrightStartYear}–${currentYear}`
      : `${config.copyrightStartYear}`;

  useSectionAnimation(
    'footer',
    footerRef,
    ({ element, profile }) => {
      if (reducedMotion || profile.reducedMotion) return;
      buildFooterTimeline(element);
    },
    [reducedMotion]
  );

  return (
    <footer
      ref={footerRef}
      id="footer"
      aria-label="Site footer and brand signature"
      className="relative overflow-hidden bg-obsidian text-ink-primary"
    >
      {/* Top Subtle Metallic Gold Divider */}
      <div
        aria-hidden="true"
        className="footer-metallic-divider origin-center h-[1px] w-full bg-gradient-to-r from-transparent via-gold/55 to-transparent"
      />

      <Container className="py-16 sm:py-20 lg:py-24">
        {/* Closing Brand Signature Emblem Lockup */}
        <div className="flex flex-col items-center text-center pb-14 lg:pb-16 border-b border-[var(--border-hairline)]">
          <div className="relative flex items-center justify-center mb-6">
            {/* Restrained Metallic Gold Halo behind Emblem */}
            <div
              aria-hidden="true"
              className="footer-emblem-halo pointer-events-none absolute -inset-8 rounded-full bg-[radial-gradient(circle,rgba(250,205,104,0.22)_0%,rgba(217,164,65,0.07)_46%,transparent_72%)]"
            />
            <div className="footer-emblem-mark relative w-16 h-16 sm:w-20 sm:h-20 rounded-[var(--radius-md)] archon-surface-recessed border border-[var(--border-metallic-gold)] flex items-center justify-center shadow-[var(--glow-gold-subtle)]">
              <img
                src={ASSET_MANIFEST.brand.emblem.src}
                srcSet={ASSET_MANIFEST.brand.emblem.srcSet}
                sizes="48px"
                width={48}
                height={46}
                alt={ASSET_MANIFEST.brand.emblem.alt}
                referrerPolicy="no-referrer"
                loading="lazy"
                decoding="async"
                className="w-10 h-10 sm:w-12 sm:h-12 object-contain"
              />
            </div>
          </div>

          <p className="footer-reveal-item text-[11px] font-mono uppercase tracking-[0.26em] text-gold">
            {config.brand}
          </p>
          <p className="footer-reveal-item mt-2.5 font-display text-xl sm:text-2xl font-medium tracking-[0.22em] uppercase text-ink-primary">
            {config.productName}{' '}
            <span className="text-ink-secondary font-normal">{config.edition}</span>
          </p>
          <p className="footer-reveal-item mt-2 text-xs font-mono tracking-[0.14em] uppercase text-[var(--color-text-tertiary)]">
            {config.category}
          </p>
        </div>

        {/* Minimal Structured Columns: Identity/Availability, Navigation, External Destinations */}
        <div className="py-12 lg:py-14 grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-12 border-b border-[var(--border-hairline)]">
          {/* Column 1: Product Availability & Brand Signature */}
          <div className="footer-reveal-item md:col-span-5 space-y-4">
            <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-amber">
              Product Availability
            </p>
            <div className="space-y-2.5 max-w-md">
              <p className="text-xs font-mono uppercase tracking-[0.14em] text-gold">
                {availability.badge} · VST3
              </p>
              <p className="text-xs leading-relaxed text-ink-secondary">
                {availability.description}
              </p>
              <p className="text-xs text-[var(--color-text-tertiary)]">
                {config.signatureLine}
              </p>
            </div>
          </div>

          {/* Column 2: Primary Site Navigation */}
          <nav
            aria-label="Footer navigation"
            className="footer-reveal-item md:col-span-3 space-y-4"
          >
            <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-amber">
              Navigation
            </p>
            <ul className="space-y-2.5">
              {config.navigationLinks.map((item) => {
                // Contact supports optional configured contactUrl (mailto:/https://) or falls back to #conversion
                const useExternalContact =
                  item.id === 'footer-contact' && isSafeFooterUrl(config.contactUrl);

                if (useExternalContact && config.contactUrl) {
                  const isMailto = config.contactUrl.startsWith('mailto:');
                  return (
                    <li key={item.id}>
                      <a
                        href={config.contactUrl}
                        target={isMailto ? undefined : '_blank'}
                        rel={isMailto ? undefined : 'noopener noreferrer'}
                        className="inline-flex items-center gap-1.5 text-xs text-ink-secondary hover:text-gold transition-colors"
                      >
                        <span>{item.label}</span>
                        {!isMailto && (
                          <ArrowUpRight className="w-3 h-3 opacity-70" aria-hidden="true" />
                        )}
                      </a>
                    </li>
                  );
                }

                if (item.sectionId) {
                  return (
                    <li key={item.id}>
                      <a
                        href={`#${item.sectionId}`}
                        onClick={(e) => {
                          e.preventDefault();
                          scrollToSection(item.sectionId!);
                        }}
                        className="text-xs text-ink-secondary hover:text-gold transition-colors"
                      >
                        {item.label}
                      </a>
                    </li>
                  );
                }

                return null;
              })}
            </ul>
          </nav>

          {/* Column 3: Official External Destinations (Configurable — Never Fabricated) */}
          <nav
            aria-label="Official XYP3RN Tech destinations"
            className="footer-reveal-item md:col-span-4 space-y-4"
          >
            <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-amber">
              Official Channels
            </p>
            <ul className="space-y-2.5">
              {config.externalDestinations.map((dest) => {
                const hasUrl = isSafeFooterUrl(dest.url);
                return (
                  <li key={dest.id} className="flex items-center justify-between gap-3">
                    {hasUrl ? (
                      <a
                        href={dest.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group inline-flex items-center gap-1.5 text-xs text-ink-secondary hover:text-gold transition-colors"
                      >
                        <span>{dest.label}</span>
                        <ArrowUpRight
                          className="w-3.5 h-3.5 text-amber/70 group-hover:text-gold transition-colors"
                          aria-hidden="true"
                        />
                      </a>
                    ) : (
                      <>
                        <span className="text-xs text-ink-secondary/70">
                          {dest.label}
                        </span>
                        <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[var(--color-text-tertiary)]">
                          Coming Soon
                        </span>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        {/* Bottom Legal, Copyright & Return-to-Top Bar */}
        <div className="footer-reveal-item pt-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 text-xs text-[var(--color-text-tertiary)]">
          <p>
            © {yearRange} {config.copyrightHolder}. All rights reserved.
          </p>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {config.legalLinks.map((legal) => {
              const hasUrl = isSafeFooterUrl(legal.url);
              if (hasUrl) {
                const isExternal = legal.url.startsWith('https://');
                return (
                  <a
                    key={legal.id}
                    href={legal.url}
                    target={isExternal ? '_blank' : undefined}
                    rel={isExternal ? 'noopener noreferrer' : undefined}
                    className="text-xs text-ink-secondary hover:text-gold transition-colors"
                  >
                    {legal.label}
                  </a>
                );
              }
              return (
                <span
                  key={legal.id}
                  className="inline-flex items-center gap-1.5 text-xs text-[var(--color-text-tertiary)]"
                >
                  <span>{legal.label}</span>
                  <span className="text-[10px] font-mono uppercase tracking-[0.1em] opacity-75">
                    (Coming Soon)
                  </span>
                </span>
              );
            })}

            <button
              type="button"
              onClick={() => scrollToSection('hero')}
              aria-label="Return to top of page"
              className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.12em] text-ink-secondary hover:text-gold transition-colors cursor-pointer"
            >
              <span>Top</span>
              <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </Container>
    </footer>
  );
};
