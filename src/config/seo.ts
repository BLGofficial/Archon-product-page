/**
 * Centralized SEO, Social Sharing & Verified Structured Data Configuration
 * for ARCHON SCROLLCRAFT (XYP3RN Tech).
 *
 * STRICT FACTUAL INTEGRITY:
 * - Structured data includes ONLY verified product and brand facts.
 * - Never fabricates price, currency, ratings, reviews, availability,
 *   operating systems, product identifiers (SKU/GTIN/MPN), or DSP benchmarks.
 */

import { ASSET_MANIFEST } from './assets';
import { FOOTER_CONFIG, isSafeFooterUrl } from './footer';
import { ARCHON_MODULES, PRODUCT_INFO, SPECIFICATION_FAQS } from './product';
import { PRODUCTION_CONFIG } from './production';

export interface SeoConfig {
  readonly title: string;
  readonly description: string;
  readonly siteName: string;
  readonly brand: string;
  readonly locale: string;
  readonly themeColor: string;
  readonly faviconPath: string;
  readonly ogImagePath: string;
  readonly ogImageWidth: number;
  readonly ogImageHeight: number;
  readonly ogImageType: string;
  readonly ogImageAlt: string;
  /** Optional production origin configured via VITE_SITE_URL (never invented) */
  readonly configuredSiteUrl: string | null;
}

export const SEO_CONFIG: SeoConfig = {
  title: `${PRODUCTION_CONFIG.siteName} | ${PRODUCT_INFO.brand}`,
  description:
    'Discover ARCHON Mastering Edition, a professional VST3 mastering plugin by XYP3RN Tech.',
  siteName: PRODUCTION_CONFIG.siteName,
  brand: PRODUCT_INFO.brand,
  locale: 'en_US',
  themeColor: '#090909',
  faviconPath: ASSET_MANIFEST.brand.emblem.src,
  ogImagePath: ASSET_MANIFEST.images.pluginMain.src,
  ogImageWidth: 1536,
  ogImageHeight: 864,
  ogImageType: 'image/jpeg',
  ogImageAlt:
    'ARCHON Mastering Edition VST3 audio mastering plugin interface by XYP3RN Tech',
  configuredSiteUrl: PRODUCTION_CONFIG.canonicalUrl,
};

/**
 * Resolves the canonical page URL dynamically from VITE_SITE_URL or current browser origin.
 * Never fabricates a domain name.
 */
export function resolveCanonicalUrl(): string {
  if (SEO_CONFIG.configuredSiteUrl) {
    return `${SEO_CONFIG.configuredSiteUrl}/`;
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    const pathname = window.location.pathname || '/';
    return `${window.location.origin}${pathname}`;
  }
  return '/';
}

/**
 * Resolves a root-relative media path (e.g. /assets/...) into an absolute URL when origin is known.
 */
export function resolveAbsoluteAssetUrl(assetPath: string, canonicalUrl: string): string {
  if (/^https?:\/\//i.test(assetPath)) return assetPath;
  try {
    const base = new URL(canonicalUrl);
    return new URL(assetPath, base.origin).toString();
  } catch {
    return assetPath;
  }
}

/**
 * Generates strictly verified Schema.org JSON-LD (@graph) for ARCHON Mastering Edition.
 * Intentionally excludes unconfirmed fields (price, offers, availability, ratings,
 * reviews, operatingSystem, softwareVersion, SKU/GTIN/MPN).
 */
export function buildVerifiedStructuredData(canonicalUrl: string): Record<string, unknown> {
  const hasAbsoluteOrigin = /^https?:\/\//i.test(canonicalUrl);
  const logoUrl = resolveAbsoluteAssetUrl(SEO_CONFIG.faviconPath, canonicalUrl);
  const imageUrl = resolveAbsoluteAssetUrl(SEO_CONFIG.ogImagePath, canonicalUrl);

  const verifiedExternalUrls = FOOTER_CONFIG.externalDestinations
    .map((dest) => dest.url)
    .filter((url): url is string => isSafeFooterUrl(url) && url.startsWith('https://'));

  const organizationNode: Record<string, unknown> = {
    '@type': 'Organization',
    '@id': hasAbsoluteOrigin ? `${canonicalUrl}#organization` : '#organization',
    name: PRODUCT_INFO.brand,
    logo: {
      '@type': 'ImageObject',
      url: logoUrl,
    },
  };
  if (verifiedExternalUrls.length > 0) {
    organizationNode.sameAs = verifiedExternalUrls;
  }

  const websiteNode: Record<string, unknown> = {
    '@type': 'WebSite',
    '@id': hasAbsoluteOrigin ? `${canonicalUrl}#website` : '#website',
    name: SEO_CONFIG.title,
    description: SEO_CONFIG.description,
    inLanguage: 'en',
    publisher: {
      '@id': organizationNode['@id'],
    },
  };
  if (hasAbsoluteOrigin) {
    websiteNode.url = canonicalUrl;
  }

  const softwareNode: Record<string, unknown> = {
    '@type': 'SoftwareApplication',
    '@id': hasAbsoluteOrigin ? `${canonicalUrl}#archon-mastering-edition` : '#archon-mastering-edition',
    name: `${PRODUCT_INFO.name} ${PRODUCT_INFO.edition}`,
    description: SEO_CONFIG.description,
    applicationCategory: 'MultimediaApplication',
    applicationSubCategory: PRODUCT_INFO.category,
    image: imageUrl,
    brand: {
      '@type': 'Brand',
      name: PRODUCT_INFO.brand,
    },
    creator: {
      '@id': organizationNode['@id'],
    },
    featureList: ARCHON_MODULES.map((m) => `${m.index} ${m.title}`),
  };
  if (hasAbsoluteOrigin) {
    softwareNode.url = canonicalUrl;
  }

  const faqNode: Record<string, unknown> = {
    '@type': 'FAQPage',
    '@id': hasAbsoluteOrigin ? `${canonicalUrl}#faq` : '#faq',
    mainEntity: SPECIFICATION_FAQS.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };

  return {
    '@context': 'https://schema.org',
    '@graph': [organizationNode, websiteNode, softwareNode, faqNode],
  };
}
