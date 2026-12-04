import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected interface error occurred.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[var(--bg-base)] p-6">
          <div className="max-w-md rounded-16 border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 shadow-card">
            <div className="mb-3 flex items-center gap-3">
              <AlertTriangle size={22} strokeWidth={1.75} className="text-[var(--color-danger)]" />
              <h1 className="font-display text-[18px] font-semibold text-[var(--text-primary)]">
                Interface recovery mode
              </h1>
            </div>
            <p className="mb-5 text-[14px] text-[var(--text-secondary)]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/';
              }}
              className="rounded-12 border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-[13px] font-medium text-[var(--text-primary)]"
            >
              Return to dashboard
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
