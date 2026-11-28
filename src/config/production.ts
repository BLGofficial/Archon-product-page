/**
 * Centralized Production Configuration for ARCHON SCROLLCRAFT (XYP3RN Tech).
 *
 * Single source of truth for deployment-level site metadata, commercial availability,
 * external destinations, contact email, and legal document links.
 *
 * STRICT FACTUAL INTEGRITY:
 * - Never invent pricing, purchase URLs, waitlist endpoints, social URLs, contact emails,
 *   or legal URLs. Every unconfigured optional value defaults to `null`.
 * - Every environment lookup uses static `import.meta.env.VITE_*` property access so Vite
 *   performs compile-time replacement reliably in production builds.
 * - Never place private API keys or backend secrets in `VITE_*` variables (they are public
 *   client-bundle values).
 */

export type ProductAvailabilityStatus = 'coming-soon' | 'available' | 'sold-out';

export interface ProductionSocialConfig {
  readonly website: string | null;
  readonly instagram: string | null;
  readonly youtube: string | null;
}

export interface ProductionLegalConfig {
  readonly privacyPolicyUrl: string | null;
  readonly termsUrl: string | null;
}

export interface ProductionConfig {
  readonly siteName: string;
  readonly canonicalUrl: string | null;
  readonly productAvailability: ProductAvailabilityStatus;
  readonly price: string | null;
  readonly purchaseUrl: string | null;
  readonly waitlistUrl: string | null;
  readonly licenseDescription: string | null;
  readonly social: ProductionSocialConfig;
  readonly contactEmail: string | null;
  readonly legal: ProductionLegalConfig;
}

const SIMPLE_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function sanitizeText(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function sanitizeOriginUrl(raw: unknown): string | null {
  const value = sanitizeText(raw);
  if (!value || value === 'MY_APP_URL') return null;
  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.origin + parsed.pathname.replace(/\/+$/, '');
    }
  } catch {
    return null;
  }
  return null;
}

function sanitizeHttpsUrl(raw: unknown): string | null {
  const value = sanitizeText(raw);
  if (!value) return null;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function sanitizeEndpointOrRelativeUrl(raw: unknown): string | null {
  const value = sanitizeText(raw);
  if (!value) return null;
  if (value.startsWith('/')) {
    return value.startsWith('//') ? null : value;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function sanitizeLegalUrl(raw: unknown): string | null {
  const value = sanitizeText(raw);
  if (!value) return null;
  if (value.startsWith('/')) {
    return value.startsWith('//') ? null : value;
  }
  return sanitizeHttpsUrl(value);
}

function sanitizeEmail(raw: unknown): string | null {
  const value = sanitizeText(raw);
  if (!value || value.length > 254) return null;
  return SIMPLE_EMAIL_PATTERN.test(value) ? value : null;
}

function sanitizeAvailabilityStatus(raw: unknown): ProductAvailabilityStatus {
  const value = sanitizeText(raw)?.toLowerCase();
  if (value === 'available' || value === 'sold-out' || value === 'coming-soon') {
    return value;
  }
  return 'coming-soon';
}

/**
 * Authoritative runtime configuration resolved strictly from verified defaults
 * and public `VITE_*` build-time environment variables.
 */
export const PRODUCTION_CONFIG: ProductionConfig = {
  siteName: sanitizeText(import.meta.env.VITE_SITE_NAME) ?? 'ARCHON Mastering Edition',
  canonicalUrl: sanitizeOriginUrl(import.meta.env.VITE_SITE_URL),
  productAvailability: sanitizeAvailabilityStatus(import.meta.env.VITE_PRODUCT_STATUS),
  price: sanitizeText(import.meta.env.VITE_PRODUCT_PRICE),
  purchaseUrl: sanitizeHttpsUrl(import.meta.env.VITE_PURCHASE_URL),
  waitlistUrl: sanitizeEndpointOrRelativeUrl(import.meta.env.VITE_WAITLIST_ENDPOINT),
  licenseDescription: sanitizeText(import.meta.env.VITE_LICENSE_DESCRIPTION),
  social: {
    website: sanitizeHttpsUrl(import.meta.env.VITE_OFFICIAL_WEBSITE_URL),
    instagram: sanitizeHttpsUrl(import.meta.env.VITE_INSTAGRAM_URL),
    youtube: sanitizeHttpsUrl(import.meta.env.VITE_YOUTUBE_URL),
  },
  contactEmail: sanitizeEmail(import.meta.env.VITE_CONTACT_EMAIL),
  legal: {
    privacyPolicyUrl: sanitizeLegalUrl(import.meta.env.VITE_PRIVACY_POLICY_URL),
    termsUrl: sanitizeLegalUrl(import.meta.env.VITE_TERMS_URL),
  },
};
