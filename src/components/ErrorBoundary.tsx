import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Global React Error Boundary catching unexpected render failures
 * and showing a calm, theme-synced recovery view without leaking internals.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Keep console quiet in production; plug into error reporting here if configured.
  }

  private handleReload = () => {
    this.setState({ hasError: false });
    window.location.hash = '#/';
    window.location.reload();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-white text-[#09090B] dark:bg-[#09090B] dark:text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl p-8 text-center border border-[#E4E4E7] dark:border-white/[0.1] bg-[#FAFAFA] dark:bg-[#111114] space-y-5">
            <div className="mx-auto h-12 w-12 rounded-2xl bg-[#A3E635]/15 border border-[#A3E635]/40 text-[#3F6212] dark:text-[#A3E635] flex items-center justify-center">
              <AlertTriangle strokeWidth={1.75} className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-2">
              <h1 className="font-display text-2xl font-bold tracking-[-0.03em]">
                Something went off-track
              </h1>
              <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                QubitLab ran into an unexpected view error. Your saved settings and code drafts are safe.
              </p>
            </div>
            <button
              type="button"
              onClick={this.handleReload}
              className="h-11 px-6 rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-sm font-bold inline-flex items-center gap-2 cursor-pointer active:scale-[0.98] transition-all"
            >
              <RotateCcw strokeWidth={2.2} className="h-4 w-4" aria-hidden="true" />
              <span>Reload QubitLab</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
