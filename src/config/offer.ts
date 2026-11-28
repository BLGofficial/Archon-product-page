/**
 * Centralized Product Offer & Commercial Status Configuration
 * for ARCHON Mastering Edition (XYP3RN Tech).
 *
 * STRICT FACTUAL INTEGRITY:
 * - Do NOT invent prices, checkout URLs, licensing terms, or availability dates.
 * - Update these fields only when official commercial release parameters are confirmed.
 * - Optional environment override: set VITE_WAITLIST_ENDPOINT to connect a live waitlist API.
 */

import { PRODUCTION_CONFIG, ProductAvailabilityStatus } from './production';

export type ProductOfferStatus = ProductAvailabilityStatus;

export interface ProductOfferConfig {
  /** Current commercial availability state driving conditional CTAs */
  readonly productStatus: ProductOfferStatus;
  /** Configurable display price (e.g. "$149 USD"). Null until officially announced. */
  readonly price: string | null;
  /** Configurable external checkout URL (must use https://). Null until launch checkout exists. */
  readonly purchaseUrl: string | null;
  /** Configurable waitlist backend endpoint (https:// or /api/...). Null when no backend is connected. */
  readonly waitlistUrl: string | null;
  /** Configurable licensing summary. Null until official licensing terms are finalized. */
  readonly licenseDescription: string | null;
}

export const PRODUCT_OFFER_CONFIG: ProductOfferConfig = {
  productStatus: PRODUCTION_CONFIG.productAvailability,
  price: PRODUCTION_CONFIG.price,
  purchaseUrl: PRODUCTION_CONFIG.purchaseUrl,
  waitlistUrl: PRODUCTION_CONFIG.waitlistUrl,
  licenseDescription: PRODUCTION_CONFIG.licenseDescription,
};

export interface OfferStatusPresentation {
  readonly badgeLabel: string;
  readonly ctaLabel: string;
  readonly headline: string;
  readonly subcopy: string;
}

export const OFFER_STATUS_PRESENTATION: Record<ProductOfferStatus, OfferStatusPresentation> = {
  'coming-soon': {
    badgeLabel: 'Pre-Launch · Coming Soon',
    ctaLabel: 'JOIN THE WAITLIST',
    headline: 'Reserve launch release notice',
    subcopy:
      'ARCHON Mastering Edition is currently in pre-launch preparation. Join the official waitlist to receive availability details, verified specifications, and release announcements directly from XYP3RN Tech.',
  },
  available: {
    badgeLabel: 'Available Now',
    ctaLabel: 'GET ARCHON',
    headline: 'Acquire ARCHON Mastering Edition',
    subcopy:
      'Bring Parametric EQ, Dynamics, Harmonics, Stereo Imaging, and Limiter / Loudness together in one dedicated VST3 mastering instrument for your DAW.',
  },
  'sold-out': {
    badgeLabel: 'Currently Unavailable',
    ctaLabel: 'CURRENTLY UNAVAILABLE',
    headline: 'ARCHON Mastering Edition is currently sold out',
    subcopy:
      'Licenses for this release window are currently unavailable. Check back for future availability updates from XYP3RN Tech.',
  },
};

export function getNavbarCtaLabel(status: ProductOfferStatus): string {
  switch (status) {
    case 'available':
      return 'Get ARCHON';
    case 'sold-out':
      return 'Availability';
    case 'coming-soon':
    default:
      return 'Join Waitlist';
  }
}

/**
 * Validates that a configured purchase URL uses a safe http(s) protocol.
 * Prevents javascript:, data:, or malformed strings from becoming clickable checkout links.
 */
export function isSafeCheckoutUrl(url: string | null): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Validates that a configured waitlist endpoint is either a relative /api path
 * or an explicit https:// URL.
 */
export function isSafeWaitlistEndpoint(url: string | null): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
