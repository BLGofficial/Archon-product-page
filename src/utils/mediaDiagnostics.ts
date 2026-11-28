import {
  ASSET_MANIFEST,
  AssetLoadStatus,
  CINEMATIC_SCENE_LIST,
} from '../config/assets';
import { logWarn } from './logger';

export interface MediaAssetDiagnostic {
  id: string;
  kind: 'scene-video' | 'scene-poster' | 'image' | 'supplementary-video';
  filename: string;
  src: string;
  status: AssetLoadStatus;
  httpStatus?: number;
  contentType?: string;
  bytes?: number;
  error?: string;
  checkedAt: string;
}

export interface MediaDiagnosticsReport {
  checkedAt: string;
  total: number;
  readyCount: number;
  missingCount: number;
  errorCount: number;
  assets: MediaAssetDiagnostic[];
  missingFilenames: string[];
}

type DiagnosticsListener = (report: MediaDiagnosticsReport) => void;

const runtimeState = new Map<string, MediaAssetDiagnostic>();
const listeners = new Set<DiagnosticsListener>();

function buildReport(): MediaDiagnosticsReport {
  const assets = Array.from(runtimeState.values());
  const readyCount = assets.filter((a) => a.status === 'ready').length;
  const missing = assets.filter((a) => a.status === 'missing');
  const errorCount = assets.filter((a) => a.status === 'error').length;

  return {
    checkedAt: new Date().toISOString(),
    total: assets.length,
    readyCount,
    missingCount: missing.length,
    errorCount,
    assets,
    missingFilenames: missing.map((m) => m.filename),
  };
}

function emitUpdate(): MediaDiagnosticsReport {
  const report = buildReport();
  if (typeof window !== 'undefined') {
    (window as unknown as Record<string, unknown>).__ARCHON_MEDIA_DIAGNOSTICS__ = report;
  }
  listeners.forEach((listener) => listener(report));
  return report;
}

/**
 * Records live runtime load status from ArchonVideo or image elements.
 */
export function recordMediaRuntimeStatus(
  id: string,
  filename: string,
  src: string,
  kind: MediaAssetDiagnostic['kind'],
  status: AssetLoadStatus,
  error?: string
): void {
  const existing = runtimeState.get(id);
  runtimeState.set(id, {
    ...existing,
    id,
    kind,
    filename,
    src,
    status,
    error,
    checkedAt: new Date().toISOString(),
  });

  if (status === 'missing' || status === 'error') {
    logWarn('MediaDiagnostics', `${status.toUpperCase()}: ${filename} (${src})`, error);
  }

  emitUpdate();
}

export function subscribeMediaDiagnostics(listener: DiagnosticsListener): () => void {
  listeners.add(listener);
  listener(buildReport());
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Lightweight network availability check using HEAD with byte-range GET fallback.
 * Never downloads full video payloads during verification.
 */
export async function probeAssetUrl(
  src: string
): Promise<{ ok: boolean; status: AssetLoadStatus; httpStatus?: number; contentType?: string; bytes?: number; error?: string }> {
  try {
    let response = await fetch(src, { method: 'HEAD' });
    if (response.status === 405 || response.status === 501) {
      response = await fetch(src, {
        method: 'GET',
        headers: { Range: 'bytes=0-0' },
      });
    }

    const contentType = response.headers.get('content-type') ?? undefined;
    const contentLengthHeader = response.headers.get('content-length');
    const bytes = contentLengthHeader ? Number.parseInt(contentLengthHeader, 10) : undefined;

    if (response.status === 404) {
      return {
        ok: false,
        status: 'missing',
        httpStatus: 404,
        error: 'HTTP 404 Not Found',
      };
    }

    if (!response.ok && response.status !== 206) {
      return {
        ok: false,
        status: 'error',
        httpStatus: response.status,
        error: `HTTP ${response.status}`,
      };
    }

    // Guard against SPA HTML fallback returning 200 OK text/html for missing asset paths
    if (contentType && contentType.includes('text/html')) {
      return {
        ok: false,
        status: 'missing',
        httpStatus: response.status,
        contentType,
        error: 'Received HTML fallback instead of media asset',
      };
    }

    return {
      ok: true,
      status: 'ready',
      httpStatus: response.status,
      contentType,
      bytes: Number.isFinite(bytes) ? bytes : undefined,
    };
  } catch (err) {
    return {
      ok: false,
      status: 'error',
      error: err instanceof Error ? err.message : 'Network error',
    };
  }
}

/**
 * Audits every registered scene video, poster, brand emblem, and interface capture.
 */
export async function runMediaDiagnostics(): Promise<MediaDiagnosticsReport> {
  const targets: Array<{
    id: string;
    kind: MediaAssetDiagnostic['kind'];
    filename: string;
    src: string;
  }> = [];

  for (const scene of CINEMATIC_SCENE_LIST) {
    targets.push({
      id: `scene:${scene.id}`,
      kind: 'scene-video',
      filename: scene.filename,
      src: scene.src,
    });
    if (scene.poster && scene.posterFilename) {
      targets.push({
        id: `poster:${scene.id}`,
        kind: 'scene-poster',
        filename: scene.posterFilename,
        src: scene.poster,
      });
    }
  }

  targets.push({
    id: `image:${ASSET_MANIFEST.brand.emblem.id}`,
    kind: 'image',
    filename: ASSET_MANIFEST.brand.emblem.filename,
    src: ASSET_MANIFEST.brand.emblem.src,
  });

  targets.push({
    id: `image:${ASSET_MANIFEST.images.pluginMain.id}`,
    kind: 'image',
    filename: ASSET_MANIFEST.images.pluginMain.filename,
    src: ASSET_MANIFEST.images.pluginMain.src,
  });

  targets.push({
    id: `image:${ASSET_MANIFEST.images.moduleSuite.id}`,
    kind: 'image',
    filename: ASSET_MANIFEST.images.moduleSuite.filename,
    src: ASSET_MANIFEST.images.moduleSuite.src,
  });

  targets.push({
    id: `video:${ASSET_MANIFEST.supplementaryVideos.launchTeaser.id}`,
    kind: 'supplementary-video',
    filename: ASSET_MANIFEST.supplementaryVideos.launchTeaser.filename,
    src: ASSET_MANIFEST.supplementaryVideos.launchTeaser.src,
  });

  await Promise.all(
    targets.map(async (target) => {
      const result = await probeAssetUrl(target.src);
      runtimeState.set(target.id, {
        id: target.id,
        kind: target.kind,
        filename: target.filename,
        src: target.src,
        status: result.status,
        httpStatus: result.httpStatus,
        contentType: result.contentType,
        bytes: result.bytes,
        error: result.error,
        checkedAt: new Date().toISOString(),
      });

      if (!result.ok) {
        logWarn(
          'MediaDiagnostics',
          `Asset unavailable: ${target.filename}`,
          result.error ?? result.status
        );
      }
    })
  );

  return emitUpdate();
}
