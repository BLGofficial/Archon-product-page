/**
 * Source-of-Truth Product Metadata for ARCHON Mastering Edition (XYP3RN Tech).
 * Strictly derived from supplied plugin screenshots and official video captures.
 * No fabricated DSP claims, pricing, benchmarks, certifications, or OS matrices.
 */

export type ModuleKey = 'eq' | 'dynamics' | 'harmonics' | 'stereo' | 'limiter';

export interface ModuleDefinition {
  readonly key: ModuleKey;
  readonly sectionId: ModuleKey;
  readonly index: string;
  readonly shortName: string;
  readonly title: string;
  readonly subtitle: string;
  readonly summary: string;
  readonly modes?: readonly string[];
  readonly observedControls: readonly string[];
  readonly displayType: string;
  readonly sheetCrop: { col: number; row: number };
}

export const PRODUCT_INFO = {
  brand: 'XYP3RN Tech',
  name: 'ARCHON',
  edition: 'Mastering Edition',
  category: 'Professional VST3 Audio Mastering Plugin',
  status: 'Coming Soon',
  tagline: 'Professional Mastering for Your DAW',
  demoSignalLabel: 'Studio Mastering Mix',
  presetExample: 'Studio Master',
  workspaceViews: ['Edit', 'Analyze'] as const,
  globalUtilities: ['Bypass', 'Gain Match', 'Mono', 'Reference'] as const,
  meteringReadouts: [
    { label: 'Integrated', unit: 'LUFS', example: '−14.0 LUFS' },
    { label: 'Short-term', unit: 'LUFS', example: '−13.2 LUFS' },
    { label: 'True peak', unit: 'dBTP', example: '−1.0 dBTP' },
    { label: 'Gain reduction', unit: 'dB', example: '1.4 dB' },
  ] as const,
} as const;

export const ARCHON_MODULES: readonly ModuleDefinition[] = [
  {
    key: 'eq',
    sectionId: 'eq',
    index: '01',
    shortName: 'EQ',
    title: 'Parametric EQ',
    subtitle: 'Spectral Shaping Across Stereo, Mid & Side',
    summary:
      'Multi-band parametric equalizer spanning 20 Hz to 20 kHz (+12 dB to −12 dB) layered over a real-time spectrum display with Stereo, Mid, and Side channel modes.',
    modes: ['Stereo', 'Mid', 'Side'],
    observedControls: ['Band Selector', 'Filter Type (e.g. Bell)', 'Frequency', 'Gain', 'Q'],
    displayType: 'Interactive EQ curve over live frequency spectrum',
    sheetCrop: { col: 0, row: 0 },
  },
  {
    key: 'dynamics',
    sectionId: 'dynamics',
    index: '02',
    shortName: 'Dynamics',
    title: 'Dynamics / Compressor',
    subtitle: 'Transfer Curve & Gain Reduction Control',
    summary:
      'Mastering dynamics module with real-time transfer curve visualization, dedicated Gain Reduction metering, and core compression controls.',
    observedControls: ['Threshold', 'Ratio', 'Attack', 'Release', 'Makeup'],
    displayType: 'Input-to-output transfer curve with dual GR meters',
    sheetCrop: { col: 1, row: 0 },
  },
  {
    key: 'harmonics',
    sectionId: 'harmonics',
    index: '03',
    shortName: 'Harmonics',
    title: 'Harmonics',
    subtitle: 'Tape, Tube & Transistor Saturation Character',
    summary:
      'Selectable analog-style harmonic coloration offering Tape, Tube, and Transistor modes alongside a saturation curve and harmonic overtone readout.',
    modes: ['Tape', 'Tube', 'Transistor'],
    observedControls: ['Drive', 'Warmth', 'Wet/Dry Mix', 'Bias'],
    displayType: 'Transfer saturation curve and harmonic overtone spectrum',
    sheetCrop: { col: 2, row: 0 },
  },
  {
    key: 'stereo',
    sectionId: 'stereo',
    index: '04',
    shortName: 'Stereo',
    title: 'Stereo Imaging',
    subtitle: 'Vectorscope Analysis & Multi-Band Width',
    summary:
      'Spatial control module combining a real-time stereo vectorscope, −1 to +1 phase correlation bar, global width/pan/space controls, and multi-band width adjustments.',
    observedControls: ['Width', 'Pan', 'Space', 'Crossover', 'Band 1 / Band 2 / Band 3', 'Correlation Meter'],
    displayType: 'Polar stereo vectorscope and phase correlation meter',
    sheetCrop: { col: 0, row: 1 },
  },
  {
    key: 'limiter',
    sectionId: 'limiter',
    index: '05',
    shortName: 'Limiter',
    title: 'Limiter / Loudness',
    subtitle: 'Ceiling Protection & Scrolling Loudness History',
    summary:
      'Final peak control stage with a scrolling waveform history showing gain reduction alongside Input, Gain Reduction, and Output meters plus LUFS / True Peak readouts.',
    observedControls: ['Threshold', 'Ceiling', 'Release', 'Lookahead'],
    displayType: 'Scrolling waveform history with gain reduction overlay',
    sheetCrop: { col: 1, row: 1 },
  },
];

export const VERIFIED_SPECIFICATIONS = [
  { label: 'Product', value: 'ARCHON Mastering Edition' },
  { label: 'Developer', value: 'XYP3RN Tech' },
  { label: 'Format', value: 'VST3 Audio Mastering Plugin' },
  { label: 'Signal Chain', value: '5 Integrated Modules (EQ, Dynamics, Harmonics, Stereo, Limiter)' },
  { label: 'Workspace Views', value: 'Edit & Analyze Modes, A/B State Comparison, Preset Browser' },
  { label: 'Metering', value: 'Input / Output dBFS (L/R), Integrated LUFS, Short-Term LUFS, True Peak (dBTP), Gain Reduction' },
  { label: 'Monitoring Controls', value: 'Bypass, Gain Match, Mono, Reference, Input/Output Trim & Link' },
  { label: 'Release Status', value: 'Coming Soon — System requirements & pricing to be announced at launch' },
] as const;

export type SpecificationStatus = 'verified' | 'coming-soon';

export interface TechnicalSpecificationField {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly status: SpecificationStatus;
  readonly note: string;
}

/**
 * Structured 12-field product specification registry.
 * Strictly separates confirmed XYP3RN Tech facts (Product Name, Edition, VST3 Format)
 * from details awaiting official release confirmation.
 */
export const TECHNICAL_SPECIFICATIONS: readonly TechnicalSpecificationField[] = [
  {
    id: 'product-name',
    label: 'Product Name',
    value: 'ARCHON',
    status: 'verified',
    note: 'Developed by XYP3RN Tech for studio mastering workflows.',
  },
  {
    id: 'edition',
    label: 'Edition',
    value: 'Mastering Edition',
    status: 'verified',
    note: 'Integrates Parametric EQ, Dynamics / Compressor, Harmonics, Stereo Imaging, and Limiter / Loudness in one interface.',
  },
  {
    id: 'plugin-format',
    label: 'Plugin Format',
    value: 'VST3',
    status: 'verified',
    note: 'Only VST3 format is currently established by the product specification.',
  },
  {
    id: 'supported-os',
    label: 'Supported Operating Systems',
    value: 'Coming Soon',
    status: 'coming-soon',
    note: 'Verified operating system compatibility will be published once confirmed for release.',
  },
  {
    id: 'supported-daws',
    label: 'Supported DAWs',
    value: 'Coming Soon',
    status: 'coming-soon',
    note: 'Confirmed VST3 host compatibility details will be announced prior to launch.',
  },
  {
    id: 'sample-rates',
    label: 'Supported Sample Rates',
    value: 'Coming Soon',
    status: 'coming-soon',
    note: 'Confirmed sample-rate specifications are awaiting final release documentation.',
  },
  {
    id: 'channel-configurations',
    label: 'Supported Channel Configurations',
    value: 'Coming Soon',
    status: 'coming-soon',
    note: 'Verified channel routing specifications will be published once confirmed.',
  },
  {
    id: 'plugin-architectures',
    label: 'Supported Plugin Architectures',
    value: 'Coming Soon',
    status: 'coming-soon',
    note: 'Confirmed architecture builds will be listed alongside official release installers.',
  },
  {
    id: 'minimum-system-requirements',
    label: 'Minimum System Requirements',
    value: 'Coming Soon',
    status: 'coming-soon',
    note: 'Hardware, memory, and display requirements are awaiting final verification.',
  },
  {
    id: 'installation-instructions',
    label: 'Installation Instructions',
    value: 'Coming Soon',
    status: 'coming-soon',
    note: 'Official installation and DAW scanning instructions will accompany the release package.',
  },
  {
    id: 'license-information',
    label: 'License Information',
    value: 'Coming Soon',
    status: 'coming-soon',
    note: 'Licensing terms, activation method, and pricing will be published at official launch.',
  },
  {
    id: 'product-version',
    label: 'Product Version',
    value: 'Coming Soon',
    status: 'coming-soon',
    note: 'Initial public release version number will be announced at launch.',
  },
];

export interface SpecificationFaqItem {
  readonly id: string;
  readonly question: string;
  readonly answer: string;
  readonly status: SpecificationStatus;
}

/**
 * Configurable product FAQ items derived strictly from confirmed product facts
 * and transparent release-status disclosures (no speculative answers).
 */
export const SPECIFICATION_FAQS: readonly SpecificationFaqItem[] = [
  {
    id: 'faq-format',
    question: 'Which plugin format is currently confirmed for ARCHON Mastering Edition?',
    answer:
      'VST3 is the only plugin format currently established for ARCHON Mastering Edition. Any additional plugin formats have not been announced and will only be listed if officially confirmed by XYP3RN Tech.',
    status: 'verified',
  },
  {
    id: 'faq-modules',
    question: 'Which processing stages are included inside ARCHON Mastering Edition?',
    answer:
      'The supplied interface includes five dedicated processing modules—01 Parametric EQ, 02 Dynamics / Compressor, 03 Harmonics (Tape, Tube, Transistor), 04 Stereo Imaging, and 05 Limiter / Loudness—alongside Input/Output dBFS, LUFS, True Peak, Gain Reduction metering, A/B comparison, and monitoring utilities.',
    status: 'verified',
  },
  {
    id: 'faq-compatibility',
    question: 'Are operating systems, DAW compatibility, and system requirements finalized?',
    answer:
      'Not yet published. Supported operating systems, verified DAW hosts, sample rates, channel configurations, plugin architectures, and minimum system requirements are awaiting final confirmation and will be published here prior to release.',
    status: 'coming-soon',
  },
  {
    id: 'faq-licensing',
    question: 'What are the licensing terms, pricing, and installation steps?',
    answer:
      'Licensing terms, activation details, installation instructions, release version, and pricing have not been published yet. All finalized commercial and installation documentation will be released directly by XYP3RN Tech at launch.',
    status: 'coming-soon',
  },
  {
    id: 'faq-visualizers',
    question: 'Do the interactive visualizers on this website process audio through the VST3 plugin?',
    answer:
      'No. All interactive EQ, Dynamics, Harmonics, Stereo, Limiter, and Before/After visualizations on this website are browser-based illustrative demonstrations designed to communicate the interface structure without performing live VST3 DSP audio processing.',
    status: 'verified',
  },
];

export {
  OFFER_STATUS_PRESENTATION,
  PRODUCT_OFFER_CONFIG,
  getNavbarCtaLabel,
  isSafeCheckoutUrl,
  isSafeWaitlistEndpoint,
} from './offer';
export type {
  OfferStatusPresentation,
  ProductOfferConfig,
  ProductOfferStatus,
} from './offer';

export {
  FOOTER_CONFIG,
  getFooterAvailabilitySummary,
  isSafeFooterUrl,
} from './footer';
export type {
  FooterConfig,
  FooterExternalDestination,
  FooterLegalLink,
  FooterNavLink,
} from './footer';


