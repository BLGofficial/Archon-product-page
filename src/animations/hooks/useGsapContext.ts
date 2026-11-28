import { DependencyList, RefObject, useEffect } from 'react';
import { gsap, initGsap } from '../gsap/config';

/**
 * Scoped GSAP lifecycle hook with guaranteed cleanup via gsap.context().revert().
 * Automatically bypasses setup when reducedMotion is enabled.
 */
export function useGsapContext(
  scopeRef: RefObject<HTMLElement | null>,
  setup: (context: gsap.Context) => void,
  deps: DependencyList = [],
  reducedMotion = false
): void {
  useEffect(() => {
    if (reducedMotion || !scopeRef.current) return;
    initGsap();
    const ctx = gsap.context(setup, scopeRef);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion, ...deps]);
}
