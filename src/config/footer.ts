/**
 * Centralized Footer, External Destination & Legal Configuration
 * for ARCHON SCROLLCRAFT (XYP3RN Tech).
 *
 * STRICT FACTUAL INTEGRITY:
 * - Do NOT invent website URLs, social profile URLs, contact emails, or legal document URLs.
 * - Supply verified https:// URLs (or mailto: for contactUrl) once official channels are live.
 * - Any null destination renders transparently as "Coming Soon" rather than a fake or dead link.
 */

import { SectionId } from '../app/routes';
import { OFFER_STATUS_PRESENTATION, PRODUCT_OFFER_CONFIG, ProductOfferStatus } from './offer';
import { PRODUCTION_CONFIG } from './production';

export interface FooterNavLink {
  readonly id: string;
  readonly label: string;
  readonly sectionId?: SectionId;
  readonly href?: string | null;
}

export interface FooterExternalDestination {
  readonly id: string;
  readonly label: string;
  readonly category: 'website' | 'social';
  /** Verified https:// destination URL, or null until officially published */
  readonly url: string | null;
}

export interface FooterLegalLink {
  readonly id: 'privacy' | 'terms';
  readonly label: string;
  /** Verified https:// or relative path URL, or null until published */
  readonly url: string | null;
}

export interface FooterConfig {
  readonly brand: string;
  readonly productName: string;
  readonly edition: string;
  readonly category: string;
  readonly signatureLine: string;
  readonly copyrightHolder: string;
  readonly copyrightStartYear: number;
  /** Optional official contact URL (https:// or mailto:). When null, Contact navigates to #conversion. */
  readonly contactUrl: string | null;
  readonly navigationLinks: readonly FooterNavLink[];
  readonly externalDestinations: readonly FooterExternalDestination[];
  readonly legalLinks: readonly FooterLegalLink[];
  readonly availabilityByStatus: Record<ProductOfferStatus, string>;
}

export const FOOTER_CONFIG: FooterConfig = {
  brand: 'XYP3RN Tech',
  productName: 'ARCHON',
  edition: 'Mastering Edition',
  category: 'Professional VST3 Audio Mastering Plugin',
  signatureLine: 'Precision engineered for studio mastering workflows.',
  copyrightHolder: 'XYP3RN Tech',
  copyrightStartYear: 2026,
  contactUrl: PRODUCTION_CONFIG.contactEmail ? `mailto:${PRODUCTION_CONFIG.contactEmail}` : null,
  navigationLinks: [
    { id: 'footer-product', label: 'Product', sectionId: 'manifesto' },
    { id: 'footer-features', label: 'Features', sectionId: 'eq' },
    { id: 'footer-specs', label: 'Technical specifications', sectionId: 'specifications' },
    { id: 'footer-faq', label: 'FAQ', sectionId: 'faq' },
    { id: 'footer-contact', label: 'Contact', sectionId: 'conversion' },
  ],
  externalDestinations: [
    {
      id: 'official-website',
      label: 'Official XYP3RN Tech Website',
      category: 'website',
      url: PRODUCTION_CONFIG.social.website,
    },
    {
      id: 'instagram',
      label: 'Instagram',
      category: 'social',
      url: PRODUCTION_CONFIG.social.instagram,
    },
    {
      id: 'youtube',
      label: 'YouTube',
      category: 'social',
      url: PRODUCTION_CONFIG.social.youtube,
    },
  ],
  legalLinks: [
    {
      id: 'privacy',
      label: 'Privacy Policy',
      url: PRODUCTION_CONFIG.legal.privacyPolicyUrl,
    },
    {
      id: 'terms',
      label: 'Terms & Conditions',
      url: PRODUCTION_CONFIG.legal.termsUrl,
    },
  ],
  availabilityByStatus: {
    'coming-soon':
      'Pre-launch — ARCHON Mastering Edition (VST3) availability, system requirements, and pricing will be announced at official release.',
    available:
      'Available now — ARCHON Mastering Edition (VST3) by XYP3RN Tech.',
    'sold-out':
      'Currently unavailable — Check back for future ARCHON Mastering Edition release availability.',
  },
};

export function getFooterAvailabilitySummary(
  status: ProductOfferStatus = PRODUCT_OFFER_CONFIG.productStatus
): { readonly badge: string; readonly description: string } {
  return {
    badge: OFFER_STATUS_PRESENTATION[status].badgeLabel,
    description: FOOTER_CONFIG.availabilityByStatus[status],
  };
}

export function isSafeFooterUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'mailto:';
  } catch {
    return false;
  }
}
