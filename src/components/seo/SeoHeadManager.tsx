import React, { useEffect } from 'react';
import {
  SEO_CONFIG,
  buildVerifiedStructuredData,
  resolveAbsoluteAssetUrl,
  resolveCanonicalUrl,
} from '../../config/seo';
import { initPerformanceMonitoring, trackPageView } from '../../services/analytics';

function upsertMetaTag(
  selector: string,
  attrName: 'name' | 'property',
  attrValue: string,
  content: string
): void {
  let tag = document.head.querySelector<HTMLMetaElement>(selector);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attrName, attrValue);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function upsertLinkTag(rel: string, href: string, type?: string): void {
  let link = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', rel);
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
  if (type) {
    link.setAttribute('type', type);
  }
}

/**
 * Synchronizes document head metadata, canonical URL, Open Graph & Twitter/X URLs,
 * and verified Schema.org JSON-LD at runtime, and initializes Core Web Vitals hooks.
 */
export const SeoHeadManager: React.FC = () => {
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const canonicalUrl = resolveCanonicalUrl();
    const absoluteOgImage = resolveAbsoluteAssetUrl(SEO_CONFIG.ogImagePath, canonicalUrl);

    document.title = SEO_CONFIG.title;

    // Canonical URL
    upsertLinkTag('canonical', canonicalUrl);

    // Core SEO & Theme
    upsertMetaTag('meta[name="description"]', 'name', 'description', SEO_CONFIG.description);
    upsertMetaTag('meta[name="theme-color"]', 'name', 'theme-color', SEO_CONFIG.themeColor);

    // Open Graph
    upsertMetaTag('meta[property="og:type"]', 'property', 'og:type', 'website');
    upsertMetaTag('meta[property="og:site_name"]', 'property', 'og:site_name', SEO_CONFIG.siteName);
    upsertMetaTag('meta[property="og:locale"]', 'property', 'og:locale', SEO_CONFIG.locale);
    upsertMetaTag('meta[property="og:title"]', 'property', 'og:title', SEO_CONFIG.title);
    upsertMetaTag(
      'meta[property="og:description"]',
      'property',
      'og:description',
      SEO_CONFIG.description
    );
    upsertMetaTag('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
    upsertMetaTag('meta[property="og:image"]', 'property', 'og:image', absoluteOgImage);
    upsertMetaTag(
      'meta[property="og:image:alt"]',
      'property',
      'og:image:alt',
      SEO_CONFIG.ogImageAlt
    );
    upsertMetaTag(
      'meta[property="og:image:width"]',
      'property',
      'og:image:width',
      String(SEO_CONFIG.ogImageWidth)
    );
    upsertMetaTag(
      'meta[property="og:image:height"]',
      'property',
      'og:image:height',
      String(SEO_CONFIG.ogImageHeight)
    );

    // Twitter / X Card
    upsertMetaTag('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image');
    upsertMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', SEO_CONFIG.title);
    upsertMetaTag(
      'meta[name="twitter:description"]',
      'name',
      'twitter:description',
      SEO_CONFIG.description
    );
    upsertMetaTag('meta[name="twitter:image"]', 'name', 'twitter:image', absoluteOgImage);
    upsertMetaTag(
      'meta[name="twitter:image:alt"]',
      'name',
      'twitter:image:alt',
      SEO_CONFIG.ogImageAlt
    );

    // Verified Schema.org JSON-LD Structured Data
    const jsonLd = buildVerifiedStructuredData(canonicalUrl);
    let script = document.head.querySelector<HTMLScriptElement>(
      'script#archon-structured-data[type="application/ld+json"]'
    );
    if (!script) {
      script = document.createElement('script');
      script.id = 'archon-structured-data';
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(jsonLd);

    // Performance & Analytics hooks (strictly no-op unless an external provider is registered)
    trackPageView();
    const stopPerf = initPerformanceMonitoring();

    return () => {
      stopPerf();
    };
  }, []);

  return null;
};
