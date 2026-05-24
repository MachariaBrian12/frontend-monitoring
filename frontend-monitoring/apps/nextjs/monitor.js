import { FrontendMonitor } from '../../sdk/monitor.js';

let monitor;

// ── Init once on client side ───────────────
export function initMonitor() {
  if (typeof window === 'undefined') return null; // SSR safe
  if (monitor) return monitor;

  monitor = new FrontendMonitor({
    appName: 'nextjs-app',
    environment: process.env.NODE_ENV,
    lokiUrl: process.env.NEXT_PUBLIC_LOKI_URL || 'http://localhost:3100',
    debug: process.env.NODE_ENV === 'development',
  }).init();

  return monitor;
}

export function getMonitor() {
  return monitor;
}

// ── Add to _app.js or layout.js ───────────
// import { initMonitor } from './monitor';
// import { useEffect } from 'react';
//
// export default function App({ Component, pageProps }) {
//   useEffect(() => { initMonitor(); }, []);
//   return <Component {...pageProps} />;
// }

// ── Web Vitals reporting (Next.js built-in) ─
export function reportWebVitals(metric) {
  if (!monitor) return;
  monitor.log('info', `Web Vital: ${metric.name}`, {
    value: Math.round(metric.value),
    rating: metric.rating,
    id: metric.id
  });
}
