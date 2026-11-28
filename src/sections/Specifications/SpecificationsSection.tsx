import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock } from 'lucide-react';
import { archonMotionEngine } from '../../animations/engine';
import {
  SPECIFICATION_FAQS,
  SpecificationStatus,
  TECHNICAL_SPECIFICATIONS,
  TechnicalSpecificationField,
} from '../../config/product';
import { SectionWrapper } from '../../components/layout/SectionWrapper';
import { SectionIndicator } from '../../components/navigation/SectionIndicator';
import { Heading, Text } from '../../components/typography/Typography';
import { FaqAccordion } from '../../components/cards/FaqAccordion';

type SpecFilter = 'all' | SpecificationStatus;

export const SpecificationsSection: React.FC = () => {
  const [filter, setFilter] = useState<SpecFilter>('all');

  useEffect(() => {
    archonMotionEngine.progress.attachSectionTracker('specifications');
    archonMotionEngine.progress.attachSectionTracker('faq');
    archonMotionEngine.refresh(90);
  }, []);

  const verifiedFields = useMemo(
    () => TECHNICAL_SPECIFICATIONS.filter((f) => f.status === 'verified'),
    []
  );
  const pendingFields = useMemo(
    () => TECHNICAL_SPECIFICATIONS.filter((f) => f.status === 'coming-soon'),
    []
  );

  const showVerified = filter === 'all' || filter === 'verified';
  const showPending = filter === 'all' || filter === 'coming-soon';

  return (
    <SectionWrapper
      id="specifications"
      ariaLabelledBy="specifications-heading"
      spacing="lg"
      tone="obsidian"
    >
      {/* Editorial Section Header */}
      <div className="space-y-6 mb-10 lg:mb-12">
        <SectionIndicator index="10" label="Technical Specifications" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
          <div className="lg:col-span-6 space-y-4">
            <Heading as="h2" variant="h1" id="specifications-heading">
              Transparent product &amp; technical specifications
            </Heading>
          </div>
          <div className="lg:col-span-6 space-y-4">
            <Text variant="body-lg">
              Every field below is sourced from the centralized ARCHON product registry and
              explicitly separates confirmed specifications from details awaiting official release
              verification.
            </Text>

            {/* Clear Status Legend & Filter Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <div className="flex flex-wrap items-center gap-4 text-xs type-mono">
                <span className="inline-flex items-center gap-1.5 text-gold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Verified ({verifiedFields.length})</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-ink-secondary">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Awaiting Confirmation ({pendingFields.length})</span>
                </span>
              </div>

              <div
                role="tablist"
                aria-label="Filter technical specifications by verification status"
                className="inline-flex items-center p-0.5 rounded-[var(--radius-sm)] bg-[var(--color-surface-deep)] border border-[var(--border-subtle)] text-[11px] type-mono"
              >
                {(
                  [
                    { id: 'all', label: `All (${TECHNICAL_SPECIFICATIONS.length})` },
                    { id: 'verified', label: 'Verified' },
                    { id: 'coming-soon', label: 'Coming Soon' },
                  ] as const
                ).map((tab) => {
                  const active = filter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setFilter(tab.id)}
                      className={`px-3 py-1 rounded-[2px] transition-colors cursor-pointer ${
                        active
                          ? 'bg-gold/15 text-gold border border-[var(--border-metallic-gold)]'
                          : 'text-ink-secondary hover:text-ink-primary border border-transparent'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Group 1: Verified Specifications (Prominent Gold-Framed Architectural Row) */}
      {showVerified && (
        <div className="mb-10">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-gold shrink-0" />
              <h3 className="font-display text-xs sm:text-sm font-semibold tracking-[0.12em] text-gold uppercase">
                Verified Specifications
              </h3>
            </div>
            <span className="type-mono text-[10px] tracking-[0.14em] text-ink-secondary uppercase">
              Confirmed by XYP3RN Tech
            </span>
          </div>

          <dl className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {verifiedFields.map((field) => (
              <SpecFieldCard key={field.id} field={field} />
            ))}
          </dl>
        </div>
      )}

      {/* Group 2: Information Awaiting Confirmation (Recessed Honest Coming-Soon Grid) */}
      {showPending && (
        <div className="mb-14 lg:mb-16">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-ink-secondary shrink-0" />
              <h3 className="font-display text-xs sm:text-sm font-semibold tracking-[0.12em] text-ink-secondary uppercase">
                Information Awaiting Confirmation
              </h3>
            </div>
            <span className="type-mono text-[10px] tracking-[0.14em] text-ink-secondary uppercase">
              To Be Published Prior to Official Launch
            </span>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {pendingFields.map((field) => (
              <SpecFieldCard key={field.id} field={field} />
            ))}
          </dl>
        </div>
      )}

      {/* Configurable FAQ Accordion */}
      <div
        id="faq"
        data-scroll-anchor="true"
        aria-labelledby="faq-heading"
        className="pt-10 border-t border-[var(--border-hairline)] grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start"
      >
        <div className="lg:col-span-4 space-y-4">
          <span className="type-mono text-[11px] tracking-[0.18em] text-cyan-signal uppercase">
            Product Questions
          </span>
          <Heading as="h3" variant="h2" id="faq-heading" className="text-xl sm:text-2xl">
            Frequently asked questions
          </Heading>
          <Text variant="body">
            Answers strictly reflect established ARCHON Mastering Edition details. Unconfirmed
            compatibility and licensing specifics are marked clearly rather than estimated.
          </Text>
        </div>

        <div className="lg:col-span-8">
          <FaqAccordion items={SPECIFICATION_FAQS} defaultOpenId="faq-format" />
        </div>
      </div>
    </SectionWrapper>
  );
};

interface SpecFieldCardProps {
  field: TechnicalSpecificationField;
}

const SpecFieldCard: React.FC<SpecFieldCardProps> = ({ field }) => {
  const isVerified = field.status === 'verified';

  return (
    <div
      className={`rounded-[var(--radius-md)] p-5 flex flex-col justify-between gap-3 transition-colors ${
        isVerified
          ? 'archon-surface-elevated border border-[var(--border-metallic-gold)] shadow-[var(--glow-gold-subtle)]'
          : 'archon-surface-recessed border border-dashed border-[var(--border-subtle)]'
      }`}
    >
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <dt className="type-mono text-[10.5px] tracking-[0.14em] text-ink-secondary uppercase">
            {field.label}
          </dt>
          <span
            className={`inline-flex items-center gap-1 type-mono text-[9.5px] tracking-[0.12em] uppercase shrink-0 ${
              isVerified ? 'text-gold' : 'text-ink-secondary/80'
            }`}
          >
            {isVerified ? (
              <>
                <CheckCircle2 className="w-3 h-3" />
                <span>Verified</span>
              </>
            ) : (
              <>
                <Clock className="w-3 h-3" />
                <span>Pending</span>
              </>
            )}
          </span>
        </div>

        <dd
          className={`font-display font-semibold tracking-[-0.01em] ${
            isVerified
              ? field.id === 'plugin-format'
                ? 'text-xl sm:text-2xl text-cyan-signal'
                : 'text-xl sm:text-2xl text-ink-primary'
              : 'text-base sm:text-lg text-ink-secondary/90'
          }`}
        >
          {field.value}
        </dd>
      </div>

      <p className="text-xs text-ink-secondary leading-relaxed pt-2 border-t border-[var(--border-hairline)]">
        {field.note}
      </p>
    </div>
  );
};
