/**
 * Single-Page Application Section Route Registry for ARCHON SCROLLCRAFT.
 * Defines semantic anchor IDs, ordering, and metadata for navigation and scroll spy.
 */

export type SectionId =
  | 'hero'
  | 'manifesto'
  | 'engine'
  | 'eq'
  | 'dynamics'
  | 'harmonics'
  | 'stereo'
  | 'limiter'
  | 'complete-engine'
  | 'comparison'
  | 'specifications'
  | 'faq'
  | 'conversion'
  | 'footer';

export interface SectionRoute {
  readonly id: SectionId;
  readonly index: string;
  readonly navLabel: string;
  readonly title: string;
  readonly group: 'intro' | 'modules' | 'system' | 'closing';
}

export const SECTION_ROUTES: readonly SectionRoute[] = [
  { id: 'hero', index: '00', navLabel: 'Start', title: 'ARCHON Mastering Edition', group: 'intro' },
  { id: 'manifesto', index: '01', navLabel: 'Product', title: 'Beyond the Signal', group: 'intro' },
  { id: 'engine', index: '02', navLabel: 'Engine', title: 'Five-Module Signal Chain', group: 'intro' },
  { id: 'eq', index: '03', navLabel: '01 EQ', title: 'Parametric EQ', group: 'modules' },
  { id: 'dynamics', index: '04', navLabel: '02 Dynamics', title: 'Dynamics / Compressor', group: 'modules' },
  { id: 'harmonics', index: '05', navLabel: '03 Harmonics', title: 'Harmonics', group: 'modules' },
  { id: 'stereo', index: '06', navLabel: '04 Stereo', title: 'Stereo Imaging', group: 'modules' },
  { id: 'limiter', index: '07', navLabel: '05 Limiter', title: 'Limiter / Loudness', group: 'modules' },
  { id: 'complete-engine', index: '08', navLabel: 'Interface', title: 'Complete Mastering Engine', group: 'system' },
  { id: 'comparison', index: '09', navLabel: 'Before / After', title: 'Signal Comparison', group: 'system' },
  { id: 'specifications', index: '10', navLabel: 'Specifications', title: 'Technical Specifications', group: 'system' },
  { id: 'faq', index: '10B', navLabel: 'FAQ', title: 'Frequently Asked Questions', group: 'system' },
  { id: 'conversion', index: '11', navLabel: 'Get ARCHON', title: 'Release & Availability', group: 'closing' },
  { id: 'footer', index: '12', navLabel: 'Footer', title: 'XYP3RN Tech', group: 'closing' },
] as const;

export const OBSERVED_SECTION_IDS: readonly SectionId[] = SECTION_ROUTES.filter(
  (r) => r.id !== 'footer'
).map((r) => r.id);
