/**
 * SceneManager
 *
 * Coordinates the six ARCHON SCROLLCRAFT cinematic scenes (01-chamber -> 06-final-reveal)
 * with their owning sections and ScrollProgressManager lifecycle events.
 * Emits scene transition callbacks only when the active scene changes.
 */

import { CINEMATIC_SCENES, SceneId } from '../../config/assets';
import { SectionId } from '../../app/routes';
import { ScrollProgressManager } from './ScrollProgressManager';

export interface SceneDescriptor {
  readonly sceneId: SceneId;
  readonly sectionId: SectionId;
  readonly playbackMode: 'cinematic' | 'scroll';
}

export type SceneTransitionListener = (nextScene: SceneId, prevScene: SceneId | null) => void;

const SECTION_TO_SCENE: Partial<Record<SectionId, SceneId>> = {
  hero: 'chamber',
  manifesto: 'sound-matter',
  engine: 'five-dimensions',
  eq: 'engineering',
  dynamics: 'engineering',
  harmonics: 'engineering',
  stereo: 'engineering',
  limiter: 'engineering',
  'complete-engine': 'mastering-engine',
  comparison: 'mastering-engine',
  conversion: 'final-reveal',
};

export class SceneManager {
  private readonly progressManager: ScrollProgressManager;
  private unsubscribeActive: (() => void) | null = null;
  private listeners = new Set<SceneTransitionListener>();
  private activeScene: SceneId = 'chamber';
  private mounted = false;

  constructor(progressManager: ScrollProgressManager) {
    this.progressManager = progressManager;
  }

  public init(): void {
    if (this.mounted) return;
    this.mounted = true;

    this.unsubscribeActive = this.progressManager.subscribeActiveSection((sectionId) => {
      const mapped = SECTION_TO_SCENE[sectionId];
      if (!mapped || mapped === this.activeScene) return;

      const prev = this.activeScene;
      this.activeScene = mapped;
      this.listeners.forEach((listener) => listener(mapped, prev));
    });
  }

  public getActiveScene(): SceneId {
    return this.activeScene;
  }

  public getSceneForSection(sectionId: SectionId): SceneDescriptor | null {
    const sceneId = SECTION_TO_SCENE[sectionId];
    if (!sceneId) return null;
    const asset = CINEMATIC_SCENES[sceneId];
    return {
      sceneId,
      sectionId,
      playbackMode: asset.playbackMode,
    };
  }

  public subscribe(listener: SceneTransitionListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public destroy(): void {
    if (!this.mounted) return;
    this.mounted = false;
    this.unsubscribeActive?.();
    this.unsubscribeActive = null;
    this.listeners.clear();
  }
}
