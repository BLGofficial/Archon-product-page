/**
 * Provider-Agnostic Analytics & Search Performance Monitoring Foundation
 * for ARCHON SCROLLCRAFT (XYP3RN Tech).
 *
 * Design principles:
 * - Zero third-party trackers or cookies loaded by default.
 * - Clean provider registration hook allows connecting GA4, Plausible, PostHog,
 *   Search Console verification, or custom Core Web Vitals telemetry without
 *   modifying UI components.
 * - Strictly non-visual: never renders telemetry or debug widgets in the UI.
 */

export type WebVitalMetricName = 'LCP' | 'CLS' | 'INP' | 'TTFB';

export interface WebVitalMetric {
  readonly name: WebVitalMetricName;
  readonly value: number;
  readonly rating: 'good' | 'needs-improvement' | 'poor';
}

export interface AnalyticsEvent {
  readonly category: 'navigation' | 'module' | 'cta' | 'waitlist' | 'media';
  readonly action: string;
  readonly label?: string;
}

export interface AnalyticsProvider {
  readonly name: string;
  trackPageView?(path: string, title: string): void;
  trackEvent?(event: AnalyticsEvent): void;
  trackWebVital?(metric: WebVitalMetric): void;
}

let activeProvider: AnalyticsProvider | null = null;

/**
 * Registers an external analytics or performance monitoring adapter at runtime.
 */
export function registerAnalyticsProvider(provider: AnalyticsProvider | null): void {
  activeProvider = provider;
}

export function trackPageView(path?: string, title?: string): void {
  if (!activeProvider?.trackPageView || typeof window === 'undefined') return;
  activeProvider.trackPageView(
    path ?? `${window.location.pathname}${window.location.search}`,
    title ?? document.title
  );
}

export function trackAnalyticsEvent(event: AnalyticsEvent): void {
  activeProvider?.trackEvent?.(event);
}

function rateMetric(name: WebVitalMetricName, value: number): WebVitalMetric['rating'] {
  switch (name) {
    case 'LCP':
      return value <= 2500 ? 'good' : value <= 4000 ? 'needs-improvement' : 'poor';
    case 'CLS':
      return value <= 0.1 ? 'good' : value <= 0.25 ? 'needs-improvement' : 'poor';
    case 'INP':
      return value <= 200 ? 'good' : value <= 500 ? 'needs-improvement' : 'poor';
    case 'TTFB':
    default:
      return value <= 800 ? 'good' : value <= 1800 ? 'needs-improvement' : 'poor';
  }
}

function reportWebVital(name: WebVitalMetricName, value: number): void {
  if (!activeProvider?.trackWebVital) return;
  activeProvider.trackWebVital({
    name,
    value: Math.round(value * 1000) / 1000,
    rating: rateMetric(name, value),
  });
}

/**
 * Initializes lightweight native PerformanceObserver hooks for Core Web Vitals
 * (LCP, CLS, TTFB) and reports strictly to a registered AnalyticsProvider.
 * Returns a cleanup callback to disconnect observers cleanly on unmount.
 */
export function initPerformanceMonitoring(): () => void {
  if (typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') {
    return () => {};
  }

  const observers: PerformanceObserver[] = [];

  // Time to First Byte (TTFB)
  try {
    const navEntries = performance.getEntriesByType('navigation');
    const nav = navEntries[0] as PerformanceNavigationTiming | undefined;
    if (nav && nav.responseStart > 0) {
      reportWebVital('TTFB', nav.responseStart);
    }
  } catch {
    // Unsupported Navigation Timing API
  }

  // Largest Contentful Paint (LCP)
  try {
    let latestLcp = 0;
    const lcpObserver = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const last = entries[entries.length - 1];
      if (last) {
        latestLcp = last.startTime;
      }
    });
    lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });
    observers.push(lcpObserver);

    const flushLcp = () => {
      if (latestLcp > 0) {
        reportWebVital('LCP', latestLcp);
      }
    };
    window.addEventListener('pagehide', flushLcp, { once: true });
  } catch {
    // Unsupported LCP observer
  }

  // Cumulative Layout Shift (CLS)
  try {
    let clsValue = 0;
    const clsObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const shift = entry as PerformanceEntry & { value?: number; hadRecentInput?: boolean };
        if (!shift.hadRecentInput && typeof shift.value === 'number') {
          clsValue += shift.value;
        }
      }
    });
    clsObserver.observe({ type: 'layout-shift', buffered: true });
    observers.push(clsObserver);

    const flushCls = () => {
      reportWebVital('CLS', clsValue);
    };
    window.addEventListener('pagehide', flushCls, { once: true });
  } catch {
    // Unsupported CLS observer
  }

  return () => {
    observers.forEach((obs) => {
      try {
        obs.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    });
  };
}
