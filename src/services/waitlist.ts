/**
 * Replaceable Waitlist Submission Service for ARCHON Mastering Edition.
 *
 * Design principles:
 * - Never pretends to persist or save email addresses when no real backend is connected.
 * - Clean WaitlistProvider interface allows swapping in any backend API, form provider,
 *   or marketing platform (e.g. REST endpoint, ConvertKit, Mailchimp, Resend) without
 *   touching UI components.
 */

import { isSafeWaitlistEndpoint } from '../config/offer';

export const WAITLIST_CONSENT_STATEMENT =
  'I consent to receive official ARCHON Mastering Edition release notifications from XYP3RN Tech.';

export interface WaitlistSubmissionPayload {
  readonly email: string;
  readonly consentGiven: true;
  readonly consentText: string;
  readonly product: string;
  readonly edition: string;
  readonly source: 'archon-launch-site';
  readonly submittedAt: string;
}

export type WaitlistErrorCode =
  | 'INVALID_EMAIL'
  | 'CONSENT_REQUIRED'
  | 'ENDPOINT_NOT_CONFIGURED'
  | 'REQUEST_FAILED'
  | 'NETWORK_ERROR';

export type WaitlistSubmissionResult =
  | {
      readonly ok: true;
      readonly email: string;
      readonly submittedAt: string;
      readonly message: string;
    }
  | {
      readonly ok: false;
      readonly code: WaitlistErrorCode;
      readonly message: string;
    };

export interface WaitlistProvider {
  readonly isConfigured: boolean;
  submit(payload: WaitlistSubmissionPayload): Promise<WaitlistSubmissionResult>;
}

export interface WaitlistValidationResult {
  readonly valid: boolean;
  readonly emailError: string | null;
  readonly consentError: string | null;
  readonly normalizedEmail: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateWaitlistInput(
  email: string,
  consentGiven: boolean
): WaitlistValidationResult {
  const normalizedEmail = email.trim();
  let emailError: string | null = null;
  let consentError: string | null = null;

  if (!normalizedEmail) {
    emailError = 'Please enter your email address.';
  } else if (normalizedEmail.length > 254 || !EMAIL_PATTERN.test(normalizedEmail)) {
    emailError = 'Please enter a valid email address (for example, name@studio.com).';
  }

  if (!consentGiven) {
    consentError = 'Please confirm your consent to receive ARCHON release announcements.';
  }

  return {
    valid: !emailError && !consentError,
    emailError,
    consentError,
    normalizedEmail,
  };
}

/**
 * Default HTTP JSON waitlist provider.
 * Sends a real POST request only when a valid waitlistUrl is configured.
 * If waitlistUrl is null or empty, explicitly returns ENDPOINT_NOT_CONFIGURED
 * instead of simulating a saved submission.
 */
export function createHttpWaitlistProvider(endpointUrl: string | null): WaitlistProvider {
  const validEndpoint = isSafeWaitlistEndpoint(endpointUrl) ? endpointUrl.trim() : null;

  return {
    isConfigured: validEndpoint !== null,

    async submit(payload: WaitlistSubmissionPayload): Promise<WaitlistSubmissionResult> {
      if (!validEndpoint) {
        return {
          ok: false,
          code: 'ENDPOINT_NOT_CONFIGURED',
          message:
            'The waitlist backend endpoint is not connected yet. Your email address was not transmitted or stored. Set VITE_WAITLIST_ENDPOINT (managed in src/config/production.ts) to enable live submissions.',
        };
      }

      const controller = new AbortController();
      const timeoutId = globalThis.setTimeout(() => controller.abort(), 12000);

      try {
        const response = await fetch(validEndpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });

        let serverMessage: string | null = null;
        try {
          const contentType = response.headers.get('content-type') ?? '';
          if (contentType.includes('application/json')) {
            const data = (await response.json()) as { message?: unknown; error?: unknown };
            if (typeof data.message === 'string' && data.message.trim()) {
              serverMessage = data.message.trim();
            } else if (typeof data.error === 'string' && data.error.trim()) {
              serverMessage = data.error.trim();
            }
          }
        } catch {
          // Non-JSON or empty response body is acceptable for 2xx webhook endpoints
        }

        if (!response.ok) {
          return {
            ok: false,
            code: 'REQUEST_FAILED',
            message:
              serverMessage ??
              `Unable to register your address right now (HTTP ${response.status}). Please try again later.`,
          };
        }

        return {
          ok: true,
          email: payload.email,
          submittedAt: payload.submittedAt,
          message:
            serverMessage ??
            'Your email address has been registered for ARCHON Mastering Edition release updates.',
        };
      } catch (error) {
        const isTimeout = error instanceof Error && error.name === 'AbortError';
        return {
          ok: false,
          code: 'NETWORK_ERROR',
          message: isTimeout
            ? 'The waitlist request timed out. Please try again in a moment.'
            : 'Unable to reach the waitlist service. Please verify your connection and try again.',
        };
      } finally {
        globalThis.clearTimeout(timeoutId);
      }
    },
  };
}
