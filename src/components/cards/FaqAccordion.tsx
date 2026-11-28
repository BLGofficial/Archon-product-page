import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { SpecificationFaqItem } from '../../config/product';

export interface FaqAccordionProps {
  items: readonly SpecificationFaqItem[];
  /** Optional default expanded item id */
  defaultOpenId?: string | null;
  className?: string;
}

/**
 * Configurable, accessible FAQ Accordion for ARCHON product information.
 * Clearly distinguishes verified facts from information awaiting confirmation.
 */
export const FaqAccordion: React.FC<FaqAccordionProps> = ({
  items,
  defaultOpenId = null,
  className = '',
}) => {
  const [openId, setOpenId] = useState<string | null>(defaultOpenId ?? items[0]?.id ?? null);

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <div className={`divide-y divide-[var(--border-hairline)] rounded-[var(--radius-lg)] archon-surface-elevated border border-[var(--border-subtle)] overflow-hidden ${className}`.trim()}>
      {items.map((item) => {
        const isOpen = openId === item.id;
        const triggerId = `faq-trigger-${item.id}`;
        const panelId = `faq-panel-${item.id}`;
        const isVerified = item.status === 'verified';

        return (
          <div key={item.id} className="transition-colors">
            <h4 className="m-0">
              <button
                id={triggerId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggleItem(item.id)}
                className={`w-full px-5 sm:px-6 py-4 sm:py-5 text-left flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                  isOpen ? 'bg-obsidian/70' : 'hover:bg-white/[0.02]'
                }`}
              >
                <div className="space-y-1.5 pr-2">
                  <span
                    className={`inline-block type-mono text-[10px] tracking-[0.16em] uppercase ${
                      isVerified ? 'text-gold' : 'text-ink-secondary'
                    }`}
                  >
                    {isVerified ? 'Verified Fact' : 'Awaiting Confirmation'}
                  </span>
                  <span className="block font-display text-sm sm:text-[15px] font-medium text-ink-primary leading-snug">
                    {item.question}
                  </span>
                </div>

                <ChevronDown
                  aria-hidden="true"
                  className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-gold' : 'text-ink-secondary'
                  }`}
                />
              </button>
            </h4>

            <div
              id={panelId}
              role="region"
              aria-labelledby={triggerId}
              hidden={!isOpen}
              className="px-5 sm:px-6 pb-5 pt-1 bg-obsidian/50 border-t border-[var(--border-hairline)]"
            >
              <p className="text-sm text-ink-secondary leading-relaxed max-w-3xl">
                {item.answer}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
};
