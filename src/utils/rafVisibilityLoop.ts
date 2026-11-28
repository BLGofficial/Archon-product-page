/**
 * Visibility-Controlled requestAnimationFrame Driver
 *
 * Guarantees zero main-thread RAF callbacks whenever a canvas or visualizer
 * is scrolled outside the viewport OR when the browser tab is hidden.
 * Eliminates idle 60fps spinning across offscreen sections.
 */

export interface VisibilityLoopOptions {
  /** Element monitored by IntersectionObserver */
  element: Element;
  /** Render/update callback executed only when visible & tab active */
  onFrame: (now: number) => void;
  /** IntersectionObserver rootMargin (default '120px 0px') */
  rootMargin?: string;
  /** IntersectionObserver threshold (default 0.01) */
  threshold?: number;
  /** Optional callback fired when loop pauses or resumes */
  onVisibilityChange?: (active: boolean) => void;
}

export function createVisibilityRafLoop({
  element,
  onFrame,
  rootMargin = '120px 0px',
  threshold = 0.01,
  onVisibilityChange,
}: VisibilityLoopOptions): () => void {
  let rafId = 0;
  let isIntersecting = false;
  let isDocVisible = typeof document === 'undefined' ? true : !document.hidden;
  let disposed = false;

  const isActive = () => !disposed && isIntersecting && isDocVisible;

  const tick = (now: number) => {
    rafId = 0;
    if (!isActive()) return;
    onFrame(now);
    if (isActive()) {
      rafId = window.requestAnimationFrame(tick);
    }
  };

  const syncLoop = () => {
    const active = isActive();
    onVisibilityChange?.(active);
    if (active) {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(tick);
      }
    } else if (rafId !== 0) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  let observer: IntersectionObserver | null = null;
  if (typeof IntersectionObserver !== 'undefined') {
    observer = new IntersectionObserver(
      (entries) => {
        const next = entries.some((e) => e.isIntersecting);
        if (next !== isIntersecting) {
          isIntersecting = next;
          syncLoop();
        }
      },
      { rootMargin, threshold }
    );
    observer.observe(element);
  } else {
    isIntersecting = true;
    syncLoop();
  }

  const handleVisibility = () => {
    isDocVisible = !document.hidden;
    syncLoop();
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibility);
  }

  return () => {
    disposed = true;
    if (rafId !== 0) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    observer?.disconnect();
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibility);
    }
  };
}
