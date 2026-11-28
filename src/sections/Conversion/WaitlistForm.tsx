import React, { useId, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { PRODUCT_INFO } from '../../config/product';
import {
  WAITLIST_CONSENT_STATEMENT,
  WaitlistProvider,
  WaitlistSubmissionResult,
  validateWaitlistInput,
} from '../../services/waitlist';
import { trackAnalyticsEvent } from '../../services/analytics';
import { Button } from '../../components/buttons/Button';

interface WaitlistFormProps {
  provider: WaitlistProvider;
  ctaLabel: string;
  heading?: string;
}

type SubmissionState =
  | { status: 'idle' }
  | { status: 'submitting' }
  | { status: 'success'; email: string; message: string }
  | { status: 'error'; code: string; message: string };

export const WaitlistForm: React.FC<WaitlistFormProps> = ({
  provider,
  ctaLabel,
  heading,
}) => {
  const uid = useId();
  const emailInputId = `${uid}-email`;
  const emailErrorId = `${uid}-email-error`;
  const consentInputId = `${uid}-consent`;
  const consentErrorId = `${uid}-consent-error`;
  const privacyNoticeId = `${uid}-privacy`;

  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const consentInputRef = useRef<HTMLInputElement | null>(null);

  const [email, setEmail] = useState('');
  const [consentGiven, setConsentGiven] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [consentError, setConsentError] = useState<string | null>(null);
  const [submission, setSubmission] = useState<SubmissionState>({ status: 'idle' });

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const validation = validateWaitlistInput(email, consentGiven);
    setEmailError(validation.emailError);
    setConsentError(validation.consentError);

    if (!validation.valid) {
      if (validation.emailError) {
        emailInputRef.current?.focus();
      } else if (validation.consentError) {
        consentInputRef.current?.focus();
      }
      return;
    }

    setSubmission({ status: 'submitting' });

    const result: WaitlistSubmissionResult = await provider.submit({
      email: validation.normalizedEmail,
      consentGiven: true,
      consentText: WAITLIST_CONSENT_STATEMENT,
      product: PRODUCT_INFO.name,
      edition: PRODUCT_INFO.edition,
      source: 'archon-launch-site',
      submittedAt: new Date().toISOString(),
    });

    if (result.ok) {
      trackAnalyticsEvent({ category: 'waitlist', action: 'submit_success' });
      setSubmission({
        status: 'success',
        email: result.email,
        message: result.message,
      });
    } else {
      trackAnalyticsEvent({ category: 'waitlist', action: 'submit_error', label: result.code });
      setSubmission({
        status: 'error',
        code: result.code,
        message: result.message,
      });
    }
  };

  const handleReset = () => {
    setEmail('');
    setConsentGiven(false);
    setEmailError(null);
    setConsentError(null);
    setSubmission({ status: 'idle' });
  };

  if (submission.status === 'success') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="archon-surface-recessed archon-border-gold rounded-[var(--radius-sm)] p-5 space-y-3"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-gold shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1.5">
            <p className="text-sm font-semibold text-ink-primary">
              Waitlist registration confirmed
            </p>
            <p className="text-xs leading-relaxed text-ink-secondary">
              {submission.message}
            </p>
            <p className="text-xs type-tech text-gold/90 break-all">
              {submission.email}
            </p>
          </div>
        </div>

        <div className="pt-2 border-t border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={handleReset}
            className="text-xs font-medium text-gold hover:underline cursor-pointer"
          >
            Register another email address
          </button>
        </div>
      </div>
    );
  }

  const isSubmitting = submission.status === 'submitting';

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {heading && (
        <p className="text-xs font-medium text-ink-primary tracking-wide">
          {heading}
        </p>
      )}

      {/* Email Field */}
      <div className="space-y-1.5">
        <label
          htmlFor={emailInputId}
          className="block text-xs font-medium text-ink-primary tracking-wide"
        >
          Email address
        </label>
        <input
          ref={emailInputRef}
          id={emailInputId}
          name="email"
          type="email"
          value={email}
          disabled={isSubmitting}
          onChange={(e) => {
            setEmail(e.target.value);
            if (emailError) setEmailError(null);
            if (submission.status === 'error') setSubmission({ status: 'idle' });
          }}
          onBlur={() => {
            if (email.trim().length > 0) {
              const { emailError: nextError } = validateWaitlistInput(email, true);
              setEmailError(nextError);
            }
          }}
          placeholder="studio@yourdomain.com"
          autoComplete="email"
          inputMode="email"
          required
          aria-required="true"
          aria-invalid={emailError ? 'true' : 'false'}
          aria-describedby={emailError ? `${emailErrorId} ${privacyNoticeId}` : privacyNoticeId}
          className={`w-full px-4 py-3 rounded-[var(--radius-sm)] bg-[var(--surface-recessed-panel)] border text-sm text-ink-primary placeholder:text-[var(--color-text-tertiary)] focus:outline-none transition-colors disabled:opacity-50 ${
            emailError
              ? 'border-signal-alert focus:border-signal-alert'
              : 'border-[var(--border-metallic)] focus:border-gold'
          }`}
        />
        {emailError && (
          <p id={emailErrorId} role="alert" className="text-xs text-signal-alert">
            {emailError}
          </p>
        )}
      </div>

      {/* Explicit Consent Checkbox */}
      <div className="space-y-1.5">
        <label
          htmlFor={consentInputId}
          className="flex items-start gap-3 cursor-pointer select-none group"
        >
          <input
            ref={consentInputRef}
            id={consentInputId}
            name="consent"
            type="checkbox"
            checked={consentGiven}
            disabled={isSubmitting}
            onChange={(e) => {
              setConsentGiven(e.target.checked);
              if (consentError) setConsentError(null);
              if (submission.status === 'error') setSubmission({ status: 'idle' });
            }}
            aria-required="true"
            aria-invalid={consentError ? 'true' : 'false'}
            aria-describedby={consentError ? consentErrorId : undefined}
            className="mt-0.5 h-4 w-4 shrink-0 rounded-[2px] border border-[var(--border-metallic)] bg-[var(--surface-recessed-panel)] accent-[#FACD68] cursor-pointer"
          />
          <span className="text-xs leading-relaxed text-ink-secondary group-hover:text-ink-primary transition-colors">
            {WAITLIST_CONSENT_STATEMENT}
          </span>
        </label>
        {consentError && (
          <p id={consentErrorId} role="alert" className="text-xs text-signal-alert pl-7">
            {consentError}
          </p>
        )}
      </div>

      {/* Backend / Network / Unconfigured Error State */}
      {submission.status === 'error' && (
        <div
          role="alert"
          aria-live="assertive"
          className="rounded-[var(--radius-sm)] bg-signal-alert/[0.08] border border-signal-alert/40 px-4 py-3 flex items-start gap-2.5"
        >
          <AlertTriangle className="w-4 h-4 text-signal-alert shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="text-xs font-semibold text-ink-primary">
              {submission.code === 'ENDPOINT_NOT_CONFIGURED'
                ? 'Submission not recorded — backend not connected'
                : 'Waitlist registration failed'}
            </p>
            <p className="text-xs leading-relaxed text-ink-secondary">
              {submission.message}
            </p>
          </div>
        </div>
      )}

      {/* Primary Submit CTA */}
      <Button
        type="submit"
        variant="primary"
        size="lg"
        fullWidth
        disabled={isSubmitting}
        className="tracking-[0.12em] uppercase"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            <span>Submitting...</span>
          </>
        ) : (
          <>
            <span>{ctaLabel}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </>
        )}
      </Button>

      {/* Privacy Notice */}
      <div
        id={privacyNoticeId}
        className="pt-2 border-t border-[var(--border-hairline)] flex items-start gap-2 text-[11px] leading-relaxed text-[var(--color-text-tertiary)]"
      >
        <ShieldCheck className="w-3.5 h-3.5 text-amber/80 shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          Privacy notice: Your email is requested exclusively for official {PRODUCT_INFO.name}{' '}
          {PRODUCT_INFO.edition} release notifications from {PRODUCT_INFO.brand} and is never sold
          or shared with third parties.{' '}
          {!provider.isConfigured &&
            'No external endpoint is currently attached, so form entries are not transmitted or stored.'}
        </p>
      </div>
    </form>
  );
};
