/**
 * Production-Safe Logging & Runtime Error Reporting for ARCHON SCROLLCRAFT.
 *
 * - Keeps production console clean (development diagnostics are suppressed in PROD).
 * - Preserves structured error/warning reporting with an optional external error
 *   reporter hook (e.g. Cloud Error Reporting, Sentry) without exposing telemetry in the UI.
 */

export interface RuntimeErrorRecord {
  readonly scope: string;
  readonly message: string;
  readonly timestamp: string;
  readonly detail?: string;
}

export type ProductionErrorReporter = (record: RuntimeErrorRecord) => void;

let activeErrorReporter: ProductionErrorReporter | null = null;
let globalHandlersInstalled = false;

export function registerErrorReporter(reporter: ProductionErrorReporter | null): void {
  activeErrorReporter = reporter;
}

export function logDev(scope: string, message: string, detail?: unknown): void {
  if (import.meta.env.PROD) return;
  if (detail !== undefined) {
    console.info(`[ARCHON:${scope}] ${message}`, detail);
  } else {
    console.info(`[ARCHON:${scope}] ${message}`);
  }
}

export function logWarn(scope: string, message: string, detail?: string): void {
  if (!import.meta.env.PROD) {
    console.warn(`[ARCHON:${scope}] ${message}${detail ? ` — ${detail}` : ''}`);
  }
  activeErrorReporter?.({
    scope,
    message,
    detail,
    timestamp: new Date().toISOString(),
  });
}

export function logError(scope: string, error: unknown, context?: string): void {
  const message = error instanceof Error ? error.message : String(error);
  const record: RuntimeErrorRecord = {
    scope,
    message,
    detail: context,
    timestamp: new Date().toISOString(),
  };

  if (import.meta.env.PROD) {
    console.error(`[ARCHON:${scope}] ${message}`);
  } else {
    console.error(`[ARCHON:${scope}] ${message}`, error, context ?? '');
  }

  activeErrorReporter?.(record);
}

/**
 * Installs lightweight top-level runtime error listeners once per session so
 * unexpected errors or failed lazy-chunk promises are captured consistently.
 */
export function installGlobalErrorHandlers(): () => void {
  if (typeof window === 'undefined' || globalHandlersInstalled) {
    return () => {};
  }

  globalHandlersInstalled = true;

  const onError = (event: ErrorEvent) => {
    logError('window', event.error ?? event.message, event.filename || undefined);
  };

  const onUnhandledRejection = (event: PromiseRejectionEvent) => {
    logError('promise', event.reason);
  };

  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onUnhandledRejection);

  return () => {
    window.removeEventListener('error', onError);
    window.removeEventListener('unhandledrejection', onUnhandledRejection);
    globalHandlersInstalled = false;
  };
}
