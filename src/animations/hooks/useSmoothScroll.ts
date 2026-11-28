import { useEffect, useState } from 'react';
import { SectionId } from '../../app/routes';
import { archonMotionEngine, ScrollToSectionOptions } from '../engine';

/**
 * Programmatic anchor navigation routed through the unified ScrollController.
 * Handles Lenis smooth scrolling, pinned ScrollTrigger sections, URL hash updates,
 * and prefers-reduced-motion deterministically.
 */
export function scrollToSection(
  id: SectionId,
  options?: ScrollToSectionOptions
): void {
  archonMotionEngine.scroll.scrollToSection(id, options);
}

/**
 * Legacy compatibility hook — scrolling is now centrally orchestrated by
 * archonMotionEngine.scroll inside App.tsx (no competing Lenis instances).
 */
export function useSmoothScroll(_disabled?: boolean): void {
  useEffect(() => {
    archonMotionEngine.init();
  }, []);
}

/**
 * Subscribes to active section transitions published by ScrollProgressManager.
 * Emits React state updates strictly when the active section ID changes.
 */
export function useActiveSection(): SectionId {
  const [activeId, setActiveId] = useState<SectionId>(() =>
    archonMotionEngine.progress.getActiveSection()
  );

  useEffect(() => {
    setActiveId(archonMotionEngine.progress.getActiveSection());
    return archonMotionEngine.progress.subscribeActiveSection((next) => {
      setActiveId(next);
    });
  }, []);

  return activeId;
}
