import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Menu, X } from 'lucide-react';
import { SectionId } from '../../app/routes';
import { ASSET_MANIFEST } from '../../config/assets';
import {
  MODULE_SUBNAV_ITEMS,
  NavItem,
  PRIMARY_CTA,
  PRIMARY_NAV_ITEMS,
} from '../../config/navigation';
import { archonMotionEngine } from '../../animations/engine';
import { scrollToSection } from '../../animations/hooks/useSmoothScroll';
import { Button } from '../buttons/Button';
import { ScrollProgressBar } from './ScrollProgressBar';

interface NavbarProps {
  activeSection: SectionId;
}

export const Navbar: React.FC<NavbarProps> = ({ activeSection }) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleButtonRef = useRef<HTMLButtonElement | null>(null);
  const firstMobileLinkRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    return archonMotionEngine.scroll.subscribe(({ scrollY }) => {
      const next = scrollY > 32;
      setScrolled((prev) => (prev === next ? prev : next));
    });
  }, []);

  // Keyboard Escape close + focus return & mobile viewport resize guard
  useEffect(() => {
    if (!mobileOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      firstMobileLinkRef.current?.focus();
    }, 40);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        toggleButtonRef.current?.focus();
      }
    };

    const onResize = () => {
      if (window.innerWidth >= 768) {
        setMobileOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [mobileOpen]);

  const handleNavigate = (e: React.MouseEvent, id: SectionId) => {
    e.preventDefault();
    setMobileOpen(false);
    scrollToSection(id);
  };

  const isNavItemActive = (item: NavItem): boolean => {
    if (item.activeGroup) {
      return item.activeGroup.includes(activeSection);
    }
    return activeSection === item.id;
  };

  const isCtaActive = isNavItemActive(PRIMARY_CTA);
  const isSolid = scrolled || mobileOpen;

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-[background-color,border-color,box-shadow,backdrop-filter] duration-300 ${
        isSolid
          ? 'bg-obsidian/92 backdrop-blur-md border-b border-[var(--border-metallic)] shadow-[0_12px_32px_rgba(0,0,0,0.45)]'
          : 'bg-gradient-to-b from-obsidian/85 via-obsidian/35 to-transparent border-b border-transparent'
      }`}
    >
      <div className="archon-container max-w-[var(--container-max)] flex items-center justify-between gap-6 h-[var(--header-height)]">
        {/* Brand Identity: XYP3RN Tech Emblem + ARCHON Wordmark */}
        <a
          href="#hero"
          onClick={(e) => handleNavigate(e, 'hero')}
          className="flex items-center gap-3 whitespace-nowrap shrink-0 group rounded-[var(--radius-xs)] py-1"
          aria-label="ARCHON by XYP3RN Tech — Return to top"
        >
          <img
            src={ASSET_MANIFEST.brand.emblem.src}
            srcSet={ASSET_MANIFEST.brand.emblem.srcSet}
            sizes="28px"
            width={28}
            height={27}
            decoding="async"
            alt={ASSET_MANIFEST.brand.emblem.alt}
            referrerPolicy="no-referrer"
            className="w-7 h-7 object-contain transition-transform duration-200 group-hover:scale-105"
          />
          <span className="flex items-baseline gap-2">
            <span className="type-brand text-sm text-ink-primary group-hover:text-gold transition-colors">
              ARCHON
            </span>
            <span className="hidden lg:inline text-[10px] font-mono uppercase tracking-[0.18em] text-ink-secondary/80">
              XYP3RN Tech
            </span>
          </span>
        </a>

        {/* Primary Desktop Navigation: Product, Features, Specifications, FAQ */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 lg:gap-10"
        >
          {PRIMARY_NAV_ITEMS.map((item) => {
            const active = isNavItemActive(item);
            return (
              <a
                key={item.id}
                href={item.href}
                aria-current={active ? 'location' : undefined}
                onClick={(e) => handleNavigate(e, item.id)}
                className={`relative py-2 text-[13px] font-medium tracking-[0.04em] transition-colors duration-150 whitespace-nowrap shrink-0 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[1.5px] after:bg-gold after:transition-all after:duration-200 ${
                  active
                    ? 'text-gold after:w-full'
                    : 'text-ink-secondary hover:text-ink-primary after:w-0 hover:after:w-full'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Primary CTA (Get ARCHON) + Mobile Drawer Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <Button
            variant={isCtaActive ? 'primary' : 'gold-outline'}
            size="sm"
            onClick={(e) => handleNavigate(e, PRIMARY_CTA.id)}
            aria-current={isCtaActive ? 'location' : undefined}
            className="hidden sm:inline-flex"
          >
            <span>{PRIMARY_CTA.label}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Button>

          <button
            ref={toggleButtonRef}
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation-drawer"
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-[var(--radius-sm)] text-ink-primary hover:text-gold hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            {mobileOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Minimal Gold Actual Page Scroll Progress Indicator */}
      <ScrollProgressBar />

      {/* Responsive Mobile Navigation Drawer + Dismiss Backdrop */}
      {mobileOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
            className="md:hidden fixed inset-x-0 top-[var(--header-height)] bottom-0 bg-obsidian/70 backdrop-blur-xs z-40"
          />

          <div
            id="mobile-navigation-drawer"
            role="dialog"
            aria-label="Mobile navigation menu"
            className="md:hidden relative z-50 border-t border-[var(--border-metallic)] bg-obsidian/98 px-5 py-6 max-h-[calc(100dvh-var(--header-height))] overflow-y-auto"
          >
            <nav aria-label="Mobile navigation" className="space-y-6">
              <div className="flex flex-col gap-1">
                {PRIMARY_NAV_ITEMS.map((item, idx) => {
                  const active = isNavItemActive(item);
                  return (
                    <a
                      key={item.id}
                      ref={idx === 0 ? firstMobileLinkRef : undefined}
                      href={item.href}
                      aria-current={active ? 'location' : undefined}
                      onClick={(e) => handleNavigate(e, item.id)}
                      className={`flex items-center justify-between py-3 px-2 rounded-[var(--radius-xs)] text-sm font-medium transition-colors ${
                        active
                          ? 'text-gold bg-gold/[0.06]'
                          : 'text-ink-primary hover:text-gold hover:bg-white/[0.03]'
                      }`}
                    >
                      <span>{item.label}</span>
                      {active && (
                        <span className="h-[1.5px] w-4 bg-gold" aria-hidden="true" />
                      )}
                    </a>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-[var(--border-hairline)]">
                <p className="text-[11px] font-mono uppercase text-amber tracking-[0.16em] mb-3 px-2">
                  Five Processing Modules
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {MODULE_SUBNAV_ITEMS.map((mod) => {
                    const active = activeSection === mod.id;
                    return (
                      <a
                        key={mod.id}
                        href={mod.href}
                        aria-current={active ? 'location' : undefined}
                        onClick={(e) => handleNavigate(e, mod.id)}
                        className={`py-2 px-2 rounded-[var(--radius-xs)] text-xs type-tech transition-colors ${
                          active
                            ? 'text-gold bg-gold/[0.06]'
                            : 'text-ink-secondary hover:text-ink-primary hover:bg-white/[0.03]'
                        }`}
                      >
                        {mod.label}
                      </a>
                    );
                  })}
                </div>
              </div>

              <Button
                variant="primary"
                size="lg"
                fullWidth
                onClick={(e) => handleNavigate(e, PRIMARY_CTA.id)}
              >
                <span>{PRIMARY_CTA.label}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            </nav>
          </div>
        </>
      )}
    </header>
  );
};
