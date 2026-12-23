import React from 'react';
import { ClubCrest } from './ClubCrest';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Something went wrong. Please reload.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('App ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#060D1F] px-4 py-10 text-[#F1F5F9]">
          <div className="w-full max-w-md rounded-2xl border border-[#1E315C] bg-[#0B152D] p-7 text-center shadow-2xl">
            <ClubCrest size="lg" />
            <h1 className="font-display mt-4 text-2xl font-bold text-[#F8FAFC]">
              Something went wrong
            </h1>
            <p className="mt-2 break-words text-xs text-[#94A3B8]">
              {this.state.message.slice(0, 180)}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 w-full rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-[#060D1F] hover:bg-[#F1F5F9]"
            >
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
