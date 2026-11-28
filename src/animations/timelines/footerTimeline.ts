import { gsap, initGsap } from '../gsap/config';

/**
 * GSAP ScrollTrigger closing signature animation for the ARCHON SCROLLCRAFT footer.
 *
 * Choreography:
 * 1. Top metallic gold divider line draws outward from center
 * 2. XYP3RN Tech brushed gold emblem reveals with controlled scale settle & subtle halo glow
 * 3. Signature typography and navigation columns rise cleanly into place
 */
export function buildFooterTimeline(footerEl: HTMLElement): void {
  initGsap();

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: footerEl,
      start: 'top 86%',
      once: true,
    },
  });

  const divider = footerEl.querySelector<HTMLElement>('.footer-metallic-divider');
  if (divider) {
    tl.fromTo(
      divider,
      { scaleX: 0, opacity: 0 },
      { scaleX: 1, opacity: 1, duration: 0.9, ease: 'power3.out' },
      0
    );
  }

  const emblemHalo = footerEl.querySelector<HTMLElement>('.footer-emblem-halo');
  if (emblemHalo) {
    tl.fromTo(
      emblemHalo,
      { scale: 0.65, opacity: 0 },
      { scale: 1, opacity: 1, duration: 1.05, ease: 'power2.out' },
      0.12
    );
  }

  const emblem = footerEl.querySelector<HTMLElement>('.footer-emblem-mark');
  if (emblem) {
    tl.fromTo(
      emblem,
      { scale: 0.84, opacity: 0, y: 14 },
      { scale: 1, opacity: 1, y: 0, duration: 0.85, ease: 'power3.out' },
      0.14
    );
  }

  const signatureItems = footerEl.querySelectorAll('.footer-reveal-item');
  if (signatureItems.length > 0) {
    tl.fromTo(
      signatureItems,
      { opacity: 0, y: 16 },
      {
        opacity: 1,
        y: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: 'power3.out',
      },
      0.24
    );
  }
}
