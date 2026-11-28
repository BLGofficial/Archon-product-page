import React from 'react';
import { useActiveSection } from '../../animations/hooks/useSmoothScroll';
import { Navbar } from './Navbar';
import { SectionProgressNav } from './SectionProgressNav';

/**
 * Isolates active-section scroll tracking so crossing section boundaries
 * only re-renders navigation chrome rather than the full 13-section page tree.
 */
export const NavigationChrome: React.FC = React.memo(() => {
  const activeSection = useActiveSection();

  return (
    <>
      <Navbar activeSection={activeSection} />
      <SectionProgressNav activeSection={activeSection} />
    </>
  );
});

NavigationChrome.displayName = 'NavigationChrome';
