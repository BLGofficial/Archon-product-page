/**
 * Centralized Asset Manifest for ARCHON SCROLLCRAFT (XYP3RN Tech).
 * - Serves web-optimized WebP images, responsive posters, and faststart H.264 MP4s from /assets/optimized/.
 * - Preserves every original unaltered source asset in /assets/aistudio/ as verified fallback & social/OG reference.
 */

export type SceneId =
  | 'chamber'
  | 'sound-matter'
  | 'five-dimensions'
  | 'engineering'
  | 'mastering-engine'
  | 'final-reveal';

export type PlaybackMode = 'cinematic' | 'scroll';

export type AssetLoadStatus = 'idle' | 'loading' | 'ready' | 'error' | 'missing';

export type MobileFallbackStrategy = 'poster' | 'tap-to-play' | 'low-preload-video';

export interface ImageAsset {
  readonly id: string;
  readonly filename: string;
  readonly src: string;
  readonly fallbackSrc: string;
  readonly srcSet?: string;
  readonly sizes?: string;
  readonly width: number;
  readonly height: number;
  readonly alt: string;
  readonly title: string;
  readonly caption: string;
}

export interface CinematicSceneAsset {
  readonly code: '01' | '02' | '03' | '04' | '05' | '06';
  readonly id: SceneId;
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly filename: string;
  readonly src: string;
  readonly fallbackSrc: string;
  readonly poster: string | null;
  readonly posterMobile: string | null;
  readonly posterFilename: string | null;
  readonly posterAlt: string;
  readonly durationSec: number;
  readonly aspectRatio: `${number}/${number}`;
  readonly status: AssetLoadStatus;
  readonly playbackMode: PlaybackMode;
  /** Optional ordered frame URLs when a scene uses frame-accurate image sequences */
  readonly frameSequence?: readonly string[];
  readonly mobileFallback: {
    readonly strategy: MobileFallbackStrategy;
    readonly posterSrc: string | null;
    readonly label: string;
  };
}

export const CINEMATIC_SCENES: Record<SceneId, CinematicSceneAsset> = {
  chamber: {
    code: '01',
    id: 'chamber',
    slug: '01-chamber',
    title: 'Chamber',
    description: 'Obsidian architectural sanctuary opening with golden waveform energy.',
    filename: '01-chamber.mp4',
    src: '/assets/optimized/01-chamber.mp4',
    fallbackSrc: '/assets/aistudio/gemini_generated_video_A41E6891_341e5df8.mp4',
    poster: '/assets/optimized/poster-01-chamber-1280.webp',
    posterMobile: '/assets/optimized/poster-01-chamber-640.webp',
    posterFilename: 'poster-01-chamber-1280.webp',
    posterAlt: 'Obsidian resonance chamber with concentric golden acoustic rings',
    durationSec: 10,
    aspectRatio: '16/9',
    status: 'idle',
    playbackMode: 'cinematic',
    mobileFallback: {
      strategy: 'poster',
      posterSrc: '/assets/optimized/poster-01-chamber-640.webp',
      label: 'Ambient chamber backdrop',
    },
  },
  'sound-matter': {
    code: '02',
    id: 'sound-matter',
    slug: '02-sound-matter',
    title: 'Sound Matter',
    description: 'Golden harmonic ribbons and cyan transient peaks converging into mastering form.',
    filename: '02-sound-matter.mp4',
    src: '/assets/optimized/02-sound-matter.mp4',
    fallbackSrc: '/assets/aistudio/gemini_generated_video_6052E137_7db4b9fd.mp4',
    poster: '/assets/optimized/poster-02-sound-matter-1280.webp',
    posterMobile: '/assets/optimized/poster-02-sound-matter-640.webp',
    posterFilename: 'poster-02-sound-matter-1280.webp',
    posterAlt: 'Gold and cyan audio waveform ribbons converging across dark studio space',
    durationSec: 10,
    aspectRatio: '16/9',
    status: 'idle',
    playbackMode: 'scroll',
    mobileFallback: {
      strategy: 'tap-to-play',
      posterSrc: '/assets/optimized/poster-02-sound-matter-640.webp',
      label: 'Tap to preview Sound Matter sequence',
    },
  },
  'five-dimensions': {
    code: '03',
    id: 'five-dimensions',
    slug: '03-five-dimensions',
    title: 'Five Dimensions',
    description: 'Spatial sequence linking EQ, Dynamics, Harmonics, Stereo, and Limiter in series.',
    filename: '03-five-dimensions.mp4',
    src: '/assets/optimized/03-five-dimensions.mp4',
    fallbackSrc: '/assets/aistudio/gemini_generated_video_7A5240BE_f1e69fd2.mp4',
    poster: '/assets/optimized/poster-03-five-dimensions-1280.webp',
    posterMobile: '/assets/optimized/poster-03-five-dimensions-640.webp',
    posterFilename: 'poster-03-five-dimensions-1280.webp',
    posterAlt: 'Five ARCHON mastering modules arranged in sequence',
    durationSec: 10,
    aspectRatio: '16/9',
    status: 'idle',
    playbackMode: 'scroll',
    mobileFallback: {
      strategy: 'tap-to-play',
      posterSrc: '/assets/optimized/poster-03-five-dimensions-640.webp',
      label: 'Tap to preview Five Dimensions sequence',
    },
  },
  engineering: {
    code: '04',
    id: 'engineering',
    slug: '04-engineering',
    title: 'Engineering',
    description: 'Close-up pass across Parametric EQ, Dynamics, Harmonics, Stereo Imaging, and Limiter.',
    filename: '04-engineering.mp4',
    src: '/assets/optimized/04-engineering.mp4',
    fallbackSrc: '/assets/aistudio/gemini_generated_video_2EBC82DC_eb606713.mp4',
    poster: '/assets/optimized/poster-04-engineering-1280.webp',
    posterMobile: '/assets/optimized/poster-04-engineering-640.webp',
    posterFilename: 'poster-04-engineering-1280.webp',
    posterAlt: 'ARCHON five-module engineering reference views',
    durationSec: 10,
    aspectRatio: '16/9',
    status: 'idle',
    playbackMode: 'scroll',
    mobileFallback: {
      strategy: 'tap-to-play',
      posterSrc: '/assets/optimized/poster-04-engineering-640.webp',
      label: 'Tap to preview Engineering macro pass',
    },
  },
  'mastering-engine': {
    code: '05',
    id: 'mastering-engine',
    slug: '05-mastering-engine',
    title: 'Mastering Engine',
    description: 'Modular chain assembly locking into the ARCHON Mastering Edition workspace.',
    filename: '05-mastering-engine.mp4',
    src: '/assets/optimized/05-mastering-engine.mp4',
    fallbackSrc: '/assets/aistudio/gemini_generated_video_66AF9BFB_8fa76eef.mp4',
    poster: '/assets/optimized/poster-05-mastering-engine-1280.webp',
    posterMobile: '/assets/optimized/poster-05-mastering-engine-640.webp',
    posterFilename: 'poster-05-mastering-engine-1280.webp',
    posterAlt: 'ARCHON Mastering Edition complete plugin interface',
    durationSec: 10,
    aspectRatio: '16/9',
    status: 'idle',
    playbackMode: 'cinematic',
    mobileFallback: {
      strategy: 'poster',
      posterSrc: '/assets/optimized/poster-05-mastering-engine-640.webp',
      label: 'ARCHON Mastering Edition workspace still',
    },
  },
  'final-reveal': {
    code: '06',
    id: 'final-reveal',
    slug: '06-final-reveal',
    title: 'Final Reveal',
    description: 'Pull-back reveal framing the ARCHON plugin and XYP3RN Tech emblem.',
    filename: '06-final-reveal.mp4',
    src: '/assets/optimized/06-final-reveal.mp4',
    fallbackSrc: '/assets/aistudio/gemini_generated_video_30A9D50F_f315c4ef.mp4',
    poster: '/assets/optimized/poster-06-final-reveal-1280.webp',
    posterMobile: '/assets/optimized/poster-06-final-reveal-640.webp',
    posterFilename: 'poster-06-final-reveal-1280.webp',
    posterAlt: 'ARCHON Mastering Edition by XYP3RN Tech — Coming Soon',
    durationSec: 10,
    aspectRatio: '16/9',
    status: 'idle',
    playbackMode: 'cinematic',
    mobileFallback: {
      strategy: 'tap-to-play',
      posterSrc: '/assets/optimized/poster-06-final-reveal-640.webp',
      label: 'Tap to play Final Reveal',
    },
  },
};

export const CINEMATIC_SCENE_LIST: readonly CinematicSceneAsset[] = [
  CINEMATIC_SCENES.chamber,
  CINEMATIC_SCENES['sound-matter'],
  CINEMATIC_SCENES['five-dimensions'],
  CINEMATIC_SCENES.engineering,
  CINEMATIC_SCENES['mastering-engine'],
  CINEMATIC_SCENES['final-reveal'],
];

export const ASSET_MANIFEST = {
  brand: {
    emblem: {
      id: 'xyp3rn-emblem',
      filename: 'emblem-256.webp',
      src: '/assets/optimized/emblem-256.webp',
      fallbackSrc: '/assets/aistudio/IMG_6640_66b1ac26.png',
      srcSet: '/assets/optimized/emblem-128.webp 128w, /assets/optimized/emblem-256.webp 256w',
      sizes: '(max-width: 640px) 64px, 80px',
      width: 256,
      height: 246,
      alt: 'XYP3RN Tech metallic gold emblem',
      title: 'XYP3RN Tech Emblem',
      caption: 'Official brushed gold XYP3RN Tech geometric mark.',
    } satisfies ImageAsset,
  },
  images: {
    pluginMain: {
      id: 'archon-main-ui',
      filename: 'plugin-main-1536.webp',
      src: '/assets/optimized/plugin-main-1536.webp',
      fallbackSrc: '/assets/aistudio/6E5BF753-E4D6-4AC4-8BE7-C0DB48FCD31A_1b312303.jpeg',
      srcSet: '/assets/optimized/plugin-main-800.webp 800w, /assets/optimized/plugin-main-1536.webp 1536w',
      sizes: '(max-width: 767px) 92vw, (max-width: 1280px) 88vw, 1240px',
      width: 1536,
      height: 864,
      alt: 'ARCHON Mastering Edition VST3 plugin interface showing the five-module chain, Parametric EQ spectrum, and input/output loudness metering',
      title: 'ARCHON Mastering Edition — Main Interface',
      caption: 'Full ARCHON workspace featuring 01 EQ through 05 Limiter and continuous LUFS / True Peak metering.',
    } satisfies ImageAsset,
    moduleSuite: {
      id: 'archon-module-suite',
      filename: 'module-suite-1376.webp',
      src: '/assets/optimized/module-suite-1376.webp',
      fallbackSrc: '/assets/aistudio/EDFE7882-8DD2-4513-A7E2-ED86CDE97945_c06e438a.jpeg',
      srcSet: '/assets/optimized/module-suite-768.webp 768w, /assets/optimized/module-suite-1376.webp 1376w',
      sizes: '(max-width: 767px) 92vw, 1200px',
      width: 1376,
      height: 768,
      alt: 'ARCHON Mastering Edition five-module suite reference sheet showing Parametric EQ, Dynamics/Compressor, Harmonics, Stereo Imaging, and Limiter/Loudness',
      title: 'Five-Module Processing Reference',
      caption: 'Reference views of all five ARCHON modules and brand panel.',
    } satisfies ImageAsset,
  },
  scenes: CINEMATIC_SCENES,
  supplementaryVideos: {
    launchTeaser: {
      id: 'launch-teaser',
      filename: 'gemini_generated_video_78F55E86_37bb6b2e.mp4',
      src: '/assets/aistudio/gemini_generated_video_78F55E86_37bb6b2e.mp4',
      title: 'ARCHON Mastering Edition — Official Teaser',
      description: 'Complete launch reveal from waveform chamber to five-module plugin launch title.',
      durationSec: 10,
      aspectRatio: '16/9' as const,
    },
  },
} as const;

export type ImageAssetKey = keyof typeof ASSET_MANIFEST.images;
