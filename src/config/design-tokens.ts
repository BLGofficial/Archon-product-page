/**
 * Centralized Design Tokens for ARCHON SCROLLCRAFT (XYP3RN Tech).
 * Synchronized with src/styles/tokens.css and Tailwind @theme tokens in src/styles/globals.css.
 */

export const DESIGN_TOKENS = {
  colors: {
    goldSignal: '#FACD68',
    metallicAmber: '#D9A441',
    obsidian: '#090909',
    elevatedSurface: '#171717',
    raisedSurface: '#1F1F22',
    deepSurface: '#0B0B0D',
    spectrumCyan: '#00C8D8',
    signalAlert: '#E85C4A',
    textPrimary: '#F2F0E9',
    textSecondary: '#929292',
    borderHairline: 'rgba(242, 240, 233, 0.08)',
    borderMetallic: 'rgba(242, 240, 233, 0.14)',
    borderMetallicGold: 'rgba(250, 205, 104, 0.42)',
  },
  surfaces: {
    canvas: 'var(--surface-canvas)',
    elevated: 'var(--surface-elevated-panel)',
    recessed: 'var(--surface-recessed-panel)',
    glass: 'var(--surface-glass-panel)',
    floating: 'var(--surface-floating-panel)',
  },
  typography: {
    display: "'Unbounded', system-ui, -apple-system, sans-serif",
    body: "'Inter', system-ui, -apple-system, sans-serif",
    mono: "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
  },
  breakpoints: {
    mobileMax: 767,
    tabletMin: 768,
    tabletMax: 1199,
    desktopMin: 1200,
  },
  spacing: {
    containerMax: 'var(--container-max)',
    gutterX: 'var(--gutter-x)',
    sectionSm: 'var(--space-section-sm)',
    sectionMd: 'var(--space-section-md)',
    sectionLg: 'var(--space-section-lg)',
    headerHeight: 'var(--header-height)',
  },
  radii: {
    sm: '6px',
    md: '10px',
    lg: '14px',
  },
  motion: {
    easeCinematic: 'power3.out',
    easeStandard: 'power2.out',
    durationFast: 0.2,
    durationBase: 0.6,
    durationSlow: 0.9,
  },
} as const;

export type DesignTokens = typeof DESIGN_TOKENS;
