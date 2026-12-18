import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error.message, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-ice-blue flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-2xl border border-light-outline-variant p-6 text-center shadow-sm">
            <h1 className="text-xl font-bold text-navy mb-2">
              कुछ तकनीकी समस्या आ गई है
            </h1>
            <p className="text-sm text-light-on-surface-variant mb-5">
              कृपया पेज को पुनः लोड करें या सीधे फ़ोन नंबर 9334458175 पर संपर्क करें।
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-md bg-navy text-white text-sm font-bold hover:bg-royal-blue transition-colors"
            >
              पेज पुनः लोड करें
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
