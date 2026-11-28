import React from 'react';
import { logError } from '../../utils/logger';

interface AppErrorBoundaryProps {
  children: React.ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
}

/**
 * Top-level production Error Boundary.
 * Ensures unexpected runtime exceptions never leave visitors on a blank screen
 * and never expose raw stack traces in the interface.
 */
export class AppErrorBoundary extends React.Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  public override state: AppErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  public override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    logError('AppErrorBoundary', error, info.componentStack ?? undefined);
  }

  private handleReload = (): void => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  public override render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="min-h-screen bg-obsidian text-ink-primary flex items-center justify-center px-6 py-16"
        >
          <div className="max-w-lg w-full rounded-[var(--radius-lg)] archon-surface-elevated border border-[var(--border-metallic-gold)] p-8 text-center space-y-5 shadow-[var(--shadow-deep)]">
            <p className="type-mono text-[11px] tracking-[0.2em] text-gold uppercase">
              XYP3RN Tech · ARCHON Mastering Edition
            </p>
            <h1 className="font-display text-2xl font-semibold text-ink-primary">
              Display interrupted
            </h1>
            <p className="text-sm text-ink-secondary leading-relaxed">
              An unexpected error prevented the interface from rendering cleanly. Reload the page to
              restore the ARCHON Mastering Edition presentation.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex items-center justify-center px-6 py-3 min-h-[44px] rounded-[var(--radius-sm)] bg-gold text-obsidian font-display text-xs font-semibold tracking-[0.14em] uppercase hover:bg-gold-highlight transition-colors cursor-pointer"
              >
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

interface SectionErrorBoundaryProps {
  sectionId: string;
  sectionLabel: string;
  children: React.ReactNode;
}

interface SectionErrorBoundaryState {
  hasError: boolean;
  retryKey: number;
}

/**
 * Per-section Error Boundary wrapping lazy-loaded Suspense sections so a transient
 * chunk download failure isolates gracefully without disrupting the rest of the site.
 */
export class SectionErrorBoundary extends React.Component<
  SectionErrorBoundaryProps,
  SectionErrorBoundaryState
> {
  public override state: SectionErrorBoundaryState = { hasError: false, retryKey: 0 };

  public static getDerivedStateFromError(): Partial<SectionErrorBoundaryState> {
    return { hasError: true };
  }

  public override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    logError(`Section:${this.props.sectionId}`, error, info.componentStack ?? undefined);
  }

  private handleRetry = (): void => {
    this.setState((prev) => ({ hasError: false, retryKey: prev.retryKey + 1 }));
  };

  public override render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <section
          id={this.props.sectionId}
          aria-label={this.props.sectionLabel}
          className="w-full bg-obsidian border-t border-[var(--border-hairline)] py-20 px-6"
        >
          <div className="max-w-xl mx-auto rounded-[var(--radius-md)] archon-surface-recessed border border-[var(--border-subtle)] p-6 text-center space-y-4">
            <p className="type-mono text-[10.5px] tracking-[0.16em] text-gold uppercase">
              {this.props.sectionLabel}
            </p>
            <p className="text-sm text-ink-secondary">
              This section could not be loaded right now. Check your connection and retry.
            </p>
            <button
              type="button"
              onClick={this.handleRetry}
              className="inline-flex items-center justify-center px-4 py-2 min-h-[40px] rounded-[var(--radius-sm)] border border-[var(--border-metallic-gold)] text-gold type-mono text-xs uppercase tracking-[0.12em] hover:bg-gold/10 transition-colors cursor-pointer"
            >
              Retry Section
            </button>
          </div>
        </section>
      );
    }

    return <React.Fragment key={this.state.retryKey}>{this.props.children}</React.Fragment>;
  }
}
