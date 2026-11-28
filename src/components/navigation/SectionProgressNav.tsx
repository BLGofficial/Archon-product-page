import React from 'react';
import { SECTION_ROUTES, SectionId } from '../../app/routes';
import { scrollToSection } from '../../animations/hooks/useSmoothScroll';

interface SectionProgressNavProps {
  activeSection: SectionId;
}

const WAYPOINT_ROUTES = SECTION_ROUTES.filter((r) => r.id !== 'footer');

/**
 * Discreet right-edge section waypoints for wide desktop viewports (xl+).
 * Keeps the screen uncluttered: displays ultra-thin metallic ticks with the active
 * chapter illuminated in gold, revealing labels cleanly on hover or keyboard focus.
 */
export const SectionProgressNav: React.FC<SectionProgressNavProps> = ({ activeSection }) => {
  return (
    <nav
      aria-label="Page section markers"
      className="hidden xl:flex fixed right-5 2xl:right-7 top-1/2 -translate-y-1/2 z-40 flex-col items-end gap-2"
    >
      {WAYPOINT_ROUTES.map((route, idx) => {
        const active = route.id === activeSection;
        const prevGroup = idx > 0 ? WAYPOINT_ROUTES[idx - 1].group : route.group;
        const groupGap = idx > 0 && prevGroup !== route.group ? 'mt-2' : '';

        return (
          <a
            key={route.id}
            href={`#${route.id}`}
            onClick={(e) => {
              e.preventDefault();
              scrollToSection(route.id);
            }}
            aria-label={`Jump to ${route.title}`}
            aria-current={active ? 'location' : undefined}
            className={`group flex items-center gap-2.5 py-0.5 px-1 rounded-[2px] cursor-pointer ${groupGap}`.trim()}
          >
            <span
              className={`text-[10.5px] type-mono tracking-[0.06em] transition-opacity duration-150 whitespace-nowrap select-none ${
                active
                  ? 'opacity-100 text-gold'
                  : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 text-ink-secondary'
              }`}
            >
              {route.navLabel}
            </span>
            <span
              className={`block h-[1.5px] transition-all duration-200 ${
                active
                  ? 'w-6 bg-gold shadow-[var(--glow-gold-subtle)]'
                  : 'w-2 bg-ink-primary/22 group-hover:w-4 group-hover:bg-ink-primary/65 group-focus-visible:w-4 group-focus-visible:bg-gold'
              }`}
              aria-hidden="true"
            />
          </a>
        );
      })}
    </nav>
  );
};
