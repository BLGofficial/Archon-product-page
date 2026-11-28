import React, { useCallback, useRef, useState } from 'react';
import { Columns2 } from 'lucide-react';
import { PRODUCT_INFO } from '../../config/product';
import { useSectionAnimation } from '../../animations/engine';
import { buildComparisonRevealTimeline } from '../../animations/timelines/comparisonTimeline';
import { SectionWrapper } from '../../components/layout/SectionWrapper';
import { SectionIndicator } from '../../components/navigation/SectionIndicator';
import { Heading, Text } from '../../components/typography/Typography';
import { FloatingInterfacePanel } from '../../components/cards/FloatingInterfacePanel';
import { BeforeAfterVisualizer } from '../../visualizers/Comparison/BeforeAfterVisualizer';

interface ComparisonSectionProps {
  reducedMotion?: boolean;
}

export const ComparisonSection: React.FC<ComparisonSectionProps> = ({
  reducedMotion = false,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const userInteractedRef = useRef<boolean>(false);
  const [previewSplitPct, setPreviewSplitPct] = useState<number | null>(null);

  const [slot, setSlot] = useState<'A' | 'B'>('A');
  const [activeUtility, setActiveUtility] =
    useState<(typeof PRODUCT_INFO.globalUtilities)[number]>('Gain Match');

  const handleUserInteract = useCallback(() => {
    if (!userInteractedRef.current) {
      userInteractedRef.current = true;
      setPreviewSplitPct(null);
    }
  }, []);

  useSectionAnimation(
    'comparison',
    sectionRef,
    ({ element, profile }) => {
      if (reducedMotion || profile.reducedMotion) return;
      buildComparisonRevealTimeline({
        sectionEl: element,
        userInteractedRef,
        onSplitPreviewUpdate: setPreviewSplitPct,
      });
    },
    [reducedMotion]
  );

  return (
    <SectionWrapper
      ref={sectionRef}
      id="comparison"
      ariaLabelledBy="comparison-heading"
      spacing="lg"
      tone="deep"
    >
      {/* Editorial Section Header */}
      <div className="space-y-6 mb-10 lg:mb-12">
        <SectionIndicator index="09" label="Before / After Visual Comparison" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
          <div className="lg:col-span-6 space-y-4">
            <Heading as="h2" variant="h1" id="comparison-heading">
              Visualizing the shift from raw signal to structured master
            </Heading>
          </div>
          <div className="lg:col-span-6 space-y-4">
            <Text variant="body-lg">
              Drag the gold divider across the split-screen spectrum and waveform display to
              compare an unprocessed demonstration signal against an illustrative mastered contour.
            </Text>
            <div className="inline-flex items-center gap-2.5 text-xs type-mono text-ink-secondary">
              <Columns2 className="w-3.5 h-3.5 text-gold shrink-0" />
              <span>
                Simulated visual demonstration only — illustrates structural signal differences
                without live audio playback.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Centerpiece Full-Width Split-Screen Before / After Comparison Console */}
      <div className="mb-10 lg:mb-12">
        <BeforeAfterVisualizer
          reducedMotion={reducedMotion}
          previewSplitPct={previewSplitPct}
          onUserInteract={handleUserInteract}
        />
      </div>

      {/* Verified Built-In ARCHON A/B Recall & Monitoring Reference Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="comp-ab-card">
          <FloatingInterfacePanel
            title="A / B State Compare"
            readout={`Active · Slot ${slot}`}
            bodyClassName="p-6 space-y-5"
          >
            <div className="flex items-center p-1 rounded-[var(--radius-sm)] bg-[var(--surface-recessed-panel)] border border-[var(--border-metallic)] w-fit">
              {(['A', 'B'] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={slot === item}
                  onClick={() => setSlot(item)}
                  className={`w-10 py-1.5 rounded-[4px] text-xs type-mono font-semibold transition-all cursor-pointer ${
                    slot === item
                      ? 'archon-gold-fill text-obsidian'
                      : 'text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
            <Text variant="body">
              ARCHON includes A/B configuration recall directly in the top plugin bar alongside
              Edit / Analyze views and preset selection ({PRODUCT_INFO.presetExample}).
            </Text>
          </FloatingInterfacePanel>
        </div>

        <div className="comp-ab-card">
          <FloatingInterfacePanel
            title="Bottom Monitoring Bar"
            readout={activeUtility}
            bodyClassName="p-6 space-y-5"
          >
            <div className="flex flex-wrap gap-2">
              {PRODUCT_INFO.globalUtilities.map((utility) => {
                const selected = activeUtility === utility;
                return (
                  <button
                    key={utility}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setActiveUtility(utility)}
                    className={`px-3.5 py-2 rounded-[var(--radius-sm)] text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                      selected
                        ? 'bg-[var(--tint-gold-active)] text-gold border border-[var(--border-metallic-gold)]'
                        : 'bg-[var(--surface-recessed-panel)] text-ink-secondary border border-[var(--border-hairline)] hover:text-ink-primary hover:border-[var(--border-metallic)]'
                    }`}
                  >
                    {utility}
                  </button>
                );
              })}
            </div>
            <Text variant="body">
              Dedicated monitoring utilities ({PRODUCT_INFO.globalUtilities.join(', ')}) sit
              anchored in the lower bar beside Input/Output Trim and Link controls.
            </Text>
          </FloatingInterfacePanel>
        </div>
      </div>
    </SectionWrapper>
  );
};
