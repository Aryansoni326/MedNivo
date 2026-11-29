import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'Unexpected UI error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF8FF] flex flex-col items-center justify-center p-6 text-center space-y-4">
          <img src="/mednivo-logo.png" alt="MedNivo" className="h-12 w-auto object-contain" />
          <h2 className="text-base font-black text-slate-900">Something went wrong</h2>
          <p className="text-xs text-slate-500 max-w-xs">{this.state.message}</p>
          <button
            type="button"
            onClick={() => {
              try {
                sessionStorage.removeItem('mednivo_nav_state_v1');
              } catch {
                // ignore
              }
              window.location.reload();
            }}
            className="px-5 py-2.5 rounded-2xl bg-purple-600 text-white text-xs font-extrabold cursor-pointer"
          >
            Return to MedNivo Home
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </React.StrictMode>
);
