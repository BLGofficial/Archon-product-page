import { SECTION_ROUTES, SectionId } from '../app/routes';

export interface NavItem {
  readonly id: SectionId;
  readonly label: string;
  readonly href: `#${SectionId}`;
  /** Section IDs that should highlight this top-level nav item as active */
  readonly activeGroup?: readonly SectionId[];
}

/**
 * Primary top navigation bar: Product, Features, Specifications, FAQ + Get ARCHON CTA.
 * Keeps header uncluttered while accurately reflecting every scroll region.
 */
export const PRIMARY_NAV_ITEMS: readonly NavItem[] = [
  {
    id: 'manifesto',
    label: 'Product',
    href: '#manifesto',
    activeGroup: ['hero', 'manifesto', 'engine'],
  },
  {
    id: 'eq',
    label: 'Features',
    href: '#eq',
    activeGroup: [
      'eq',
      'dynamics',
      'harmonics',
      'stereo',
      'limiter',
      'complete-engine',
      'comparison',
    ],
  },
  {
    id: 'specifications',
    label: 'Specifications',
    href: '#specifications',
    activeGroup: ['specifications'],
  },
  {
    id: 'faq',
    label: 'FAQ',
    href: '#faq',
    activeGroup: ['faq'],
  },
];

export const PRIMARY_CTA: NavItem = {
  id: 'conversion',
  label: 'Get ARCHON',
  href: '#conversion',
  activeGroup: ['conversion'],
};

export const MODULE_SUBNAV_ITEMS: readonly NavItem[] = [
  { id: 'eq', label: '01 EQ', href: '#eq' },
  { id: 'dynamics', label: '02 Dynamics', href: '#dynamics' },
  { id: 'harmonics', label: '03 Harmonics', href: '#harmonics' },
  { id: 'stereo', label: '04 Stereo', href: '#stereo' },
  { id: 'limiter', label: '05 Limiter', href: '#limiter' },
];

export const ALL_SECTION_NAV: readonly NavItem[] = SECTION_ROUTES.map((route) => ({
  id: route.id,
  label: route.navLabel,
  href: `#${route.id}`,
}));
