import { useEffect } from 'react';
import { FrontendMonitor } from '../../sdk/monitor.js';

// ── Initialize monitor ─────────────────────
export const monitor = new FrontendMonitor({
  appName: 'react-app',
  environment: process.env.NODE_ENV,
  lokiUrl: process.env.REACT_APP_LOKI_URL || 'http://localhost:3100',
  debug: process.env.NODE_ENV === 'development',
}).init();

// ── Error Boundary Component ───────────────
import { Component } from 'react';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    monitor.log('error', 'React Error Boundary caught error', {
      error: error.message,
      stack: error.stack,
      componentStack: info.componentStack
    });
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || <h2>Something went wrong.</h2>;
    }
    return this.props.children;
  }
}

// ── Hook: track page views ─────────────────
export function usePageTracking() {
  useEffect(() => {
    monitor.trackPageView(window.location.pathname);
  }, [window.location.pathname]);
}

// ── Hook: track custom events ──────────────
export function useTrackEvent() {
  return (name, data) => monitor.trackEvent(name, data);
}

// ── Usage in your App.jsx ──────────────────
// import { ErrorBoundary, usePageTracking } from './monitor';
//
// function App() {
//   usePageTracking();
//   return (
//     <ErrorBoundary>
//       <YourApp />
//     </ErrorBoundary>
//   );
// }
