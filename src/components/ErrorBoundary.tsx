import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Something went wrong.' };
  }

  componentDidCatch(error: Error) {
    console.error('VITA BELLA boundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--vb-bg)] text-[var(--vb-text)]">
          <div className="vb-card max-w-md w-full p-8 text-center space-y-4">
            <h1 className="font-display text-2xl font-bold">We hit a quiet bump</h1>
            <p className="text-sm text-[var(--vb-muted)] leading-relaxed break-words">
              {this.state.message}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-[var(--vb-accent)] hover:bg-[var(--vb-accent-strong)] transition-colors cursor-pointer"
            >
              Reload Vita Bella
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
