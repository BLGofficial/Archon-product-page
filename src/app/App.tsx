import React, { Suspense, lazy, useEffect } from 'react';
import { archonMotionEngine, useMotionProfile } from '../animations/engine';
import { runMediaDiagnostics } from '../utils/mediaDiagnostics';
import { SectionErrorBoundary } from '../components/layout/ErrorBoundary';
import { SkipLink } from '../components/layout/SkipLink';
import { SeoHeadManager } from '../components/seo/SeoHeadManager';
import { NavigationChrome } from '../components/navigation/NavigationChrome';
import { HeroSection } from '../sections/Hero/HeroSection';
import { ManifestoSection } from '../sections/Manifesto/ManifestoSection';

// Dynamically code-split below-the-fold sections & heavy interactive visualizers
const EngineSection = lazy(() =>
  import('../sections/Engine/EngineSection').then((m) => ({ default: m.EngineSection }))
);
const EQSection = lazy(() =>
  import('../sections/EQ/EQSection').then((m) => ({ default: m.EQSection }))
);
const DynamicsSection = lazy(() =>
  import('../sections/Dynamics/DynamicsSection').then((m) => ({ default: m.DynamicsSection }))
);
const HarmonicsSection = lazy(() =>
  import('../sections/Harmonics/HarmonicsSection').then((m) => ({ default: m.HarmonicsSection }))
);
const StereoSection = lazy(() =>
  import('../sections/Stereo/StereoSection').then((m) => ({ default: m.StereoSection }))
);
const LimiterSection = lazy(() =>
  import('../sections/Limiter/LimiterSection').then((m) => ({ default: m.LimiterSection }))
);
const CompleteEngineSection = lazy(() =>
  import('../sections/CompleteEngine/CompleteEngineSection').then((m) => ({
    default: m.CompleteEngineSection,
  }))
);
const ComparisonSection = lazy(() =>
  import('../sections/Comparison/ComparisonSection').then((m) => ({
    default: m.ComparisonSection,
  }))
);
const SpecificationsSection = lazy(() =>
  import('../sections/Specifications/SpecificationsSection').then((m) => ({
    default: m.SpecificationsSection,
  }))
);
const ConversionSection = lazy(() =>
  import('../sections/Conversion/ConversionSection').then((m) => ({
    default: m.ConversionSection,
  }))
);
const FooterSection = lazy(() =>
  import('../sections/Footer/FooterSection').then((m) => ({ default: m.FooterSection }))
);

interface SectionPlaceholderProps {
  id: string;
  minHeightClass: string;
}

const SectionPlaceholder: React.FC<SectionPlaceholderProps> = ({ id, minHeightClass }) => (
  <div
    id={id}
    aria-hidden="true"
    className={`w-full bg-obsidian border-t border-[var(--border-hairline)] ${minHeightClass}`}
  />
);

export default function App() {
  const motionProfile = useMotionProfile();
  const reducedMotion = motionProfile.reducedMotion;

  useEffect(() => {
    archonMotionEngine.init();
    archonMotionEngine.refresh(180);

    // Expose on-demand media audit helper in development without firing upfront HEAD requests
    if (import.meta.env.DEV) {
      (window as unknown as Record<string, unknown>).__runArchonMediaAudit = () =>
        runMediaDiagnostics();
    }

    return () => {
      archonMotionEngine.destroy();
    };
  }, []);

  return (
    <div className="min-h-screen bg-obsidian text-ink-primary">
      <SeoHeadManager />
      <SkipLink />
      <NavigationChrome />

      <main id="main-content" tabIndex={-1} className="focus:outline-none">
        {/* Critical Above-the-Fold Experience (Eagerly Loaded) */}
        <HeroSection reducedMotion={reducedMotion} />
        <ManifestoSection reducedMotion={reducedMotion} />

        {/* Dynamically Loaded Feature & Visualizer Sections (Isolated with SectionErrorBoundary) */}
        <SectionErrorBoundary sectionId="engine" sectionLabel="Five-Module Engine">
          <Suspense fallback={<SectionPlaceholder id="engine" minHeightClass="min-h-[100dvh]" />}>
            <EngineSection reducedMotion={reducedMotion} />
          </Suspense>
        </SectionErrorBoundary>

        <SectionErrorBoundary sectionId="eq" sectionLabel="01 Parametric EQ">
          <Suspense fallback={<SectionPlaceholder id="eq" minHeightClass="min-h-[780px]" />}>
            <EQSection reducedMotion={reducedMotion} />
          </Suspense>
        </SectionErrorBoundary>

        <SectionErrorBoundary sectionId="dynamics" sectionLabel="02 Dynamics / Compressor">
          <Suspense fallback={<SectionPlaceholder id="dynamics" minHeightClass="min-h-[780px]" />}>
            <DynamicsSection reducedMotion={reducedMotion} />
          </Suspense>
        </SectionErrorBoundary>

        <SectionErrorBoundary sectionId="harmonics" sectionLabel="03 Harmonics">
          <Suspense fallback={<SectionPlaceholder id="harmonics" minHeightClass="min-h-[760px]" />}>
            <HarmonicsSection reducedMotion={reducedMotion} />
          </Suspense>
        </SectionErrorBoundary>

        <SectionErrorBoundary sectionId="stereo" sectionLabel="04 Stereo Imaging">
          <Suspense fallback={<SectionPlaceholder id="stereo" minHeightClass="min-h-[780px]" />}>
            <StereoSection reducedMotion={reducedMotion} />
          </Suspense>
        </SectionErrorBoundary>

        <SectionErrorBoundary sectionId="limiter" sectionLabel="05 Limiter / Loudness">
          <Suspense fallback={<SectionPlaceholder id="limiter" minHeightClass="min-h-[820px]" />}>
            <LimiterSection reducedMotion={reducedMotion} />
          </Suspense>
        </SectionErrorBoundary>

        <SectionErrorBoundary sectionId="complete-engine" sectionLabel="Complete Mastering Engine">
          <Suspense
            fallback={<SectionPlaceholder id="complete-engine" minHeightClass="min-h-[960px]" />}
          >
            <CompleteEngineSection reducedMotion={reducedMotion} />
          </Suspense>
        </SectionErrorBoundary>

        <SectionErrorBoundary sectionId="comparison" sectionLabel="Before / After Comparison">
          <Suspense fallback={<SectionPlaceholder id="comparison" minHeightClass="min-h-[760px]" />}>
            <ComparisonSection reducedMotion={reducedMotion} />
          </Suspense>
        </SectionErrorBoundary>

        <SectionErrorBoundary sectionId="specifications" sectionLabel="Technical Specifications & FAQ">
          <Suspense
            fallback={
              <div
                id="specifications"
                aria-hidden="true"
                className="w-full bg-obsidian border-t border-[var(--border-hairline)] min-h-[720px] flex flex-col justify-end"
              >
                <div id="faq" aria-hidden="true" className="h-px w-full" />
              </div>
            }
          >
            <SpecificationsSection />
          </Suspense>
        </SectionErrorBoundary>

        <SectionErrorBoundary sectionId="conversion" sectionLabel="Release & Availability">
          <Suspense fallback={<SectionPlaceholder id="conversion" minHeightClass="min-h-[840px]" />}>
            <ConversionSection reducedMotion={reducedMotion} />
          </Suspense>
        </SectionErrorBoundary>
      </main>

      <SectionErrorBoundary sectionId="footer" sectionLabel="XYP3RN Tech Footer">
        <Suspense fallback={<SectionPlaceholder id="footer" minHeightClass="min-h-[420px]" />}>
          <FooterSection reducedMotion={reducedMotion} />
        </Suspense>
      </SectionErrorBoundary>
    </div>
  );
}
