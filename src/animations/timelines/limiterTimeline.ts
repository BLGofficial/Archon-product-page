import { gsap, initGsap } from '../gsap/config';

/**
 * Smooth, controlled GSAP ScrollTrigger animations for Section 07 — Limiter / Loudness:
 * 1. Reveals the Limiter mastering console, metering columns, and loudness information panel.
 * 2. Drives the final camera pull-back transition revealing all five ARCHON processing modules
 *    in series (01 EQ -> 02 Dynamics -> 03 Harmonics -> 04 Stereo -> 05 Limiter).
 */
export function buildLimiterRevealTimeline(sectionEl: HTMLElement): void {
  initGsap();

  // Part A: Controlled console entrance
  gsap.set('.limiter-console-shell', { opacity: 0, y: 26 });
  gsap.set('.limiter-meters-col', { opacity: 0, x: 16 });
  gsap.set('.limiter-loudness-panel', { opacity: 0, y: 14 });
  gsap.set('.limiter-control-deck', { opacity: 0, y: 12 });

  const entranceTl = gsap.timeline({
    scrollTrigger: {
      trigger: sectionEl,
      start: 'top 72%',
      once: true,
    },
    defaults: { ease: 'power3.out' },
  });

  entranceTl
    .to('.limiter-console-shell', { opacity: 1, y: 0, duration: 0.68 }, 0)
    .to('.limiter-meters-col', { opacity: 1, x: 0, duration: 0.58 }, 0.25)
    .to('.limiter-loudness-panel', { opacity: 1, y: 0, duration: 0.55 }, 0.42)
    .to('.limiter-control-deck', { opacity: 1, y: 0, duration: 0.52 }, 0.56);

  // Part B: Final scrubbed camera pull-back revealing all five ARCHON processing modules
  const pullbackEl = sectionEl.querySelector<HTMLElement>('.limiter-pullback-stage');
  if (!pullbackEl) return;

  const pullbackTl = gsap.timeline({
    scrollTrigger: {
      trigger: pullbackEl,
      start: 'top 86%',
      end: 'top 28%',
      scrub: 0.55,
      invalidateOnRefresh: true,
    },
  });

  pullbackTl.fromTo(
    '.limiter-pullback-camera',
    { scale: 1.08, y: 18, opacity: 0.72 },
    { scale: 1, y: 0, opacity: 1, ease: 'none', duration: 1 },
    0
  );

  pullbackTl.fromTo(
    '.limiter-pullback-card',
    { opacity: 0.35, y: 20 },
    { opacity: 1, y: 0, stagger: 0.08, ease: 'power2.out', duration: 0.75 },
    0.1
  );
}
