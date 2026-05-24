/**
 * Universal Frontend Monitoring SDK
 * Works with React, Next.js, Vue, and plain HTML/JS
 */

class FrontendMonitor {
  constructor(config = {}) {
    this.config = {
      appName: config.appName || 'frontend-app',
      environment: config.environment || 'development',
      lokiUrl: config.lokiUrl || 'http://localhost:3101',
      tempoUrl: config.tempoUrl || 'http://localhost:4318',
      debug: config.debug || false,
    };
    this.sessionId = this._generateId();
    this.userId = null;
  }

  // ── Initialize everything ──────────────────
  init() {
    this._trackErrors();
    this._trackPerformance();
    this._trackUserBehavior();
    this._trackWebVitals();
    this.log('info', `Monitor initialized for ${this.config.appName}`);
    console.log(`✅ FrontendMonitor ready for ${this.config.appName}`);
    return this;
  }

  // ── Error Tracking ─────────────────────────
  _trackErrors() {
    window.addEventListener('error', (e) => {
      this.log('error', `JS Error: ${e.message}`, {
        filename: e.filename,
        line: e.lineno,
        column: e.colno,
        stack: e.error?.stack
      });
    });

    window.addEventListener('unhandledrejection', (e) => {
      this.log('error', `Unhandled Promise: ${e.reason}`, {
        reason: String(e.reason)
      });
    });
  }

  // ── Performance Tracking ───────────────────
  _trackPerformance() {
    window.addEventListener('load', () => {
      setTimeout(() => {
        const nav = performance.getEntriesByType('navigation')[0];
        if (!nav) return;
        const metrics = {
          dns: Math.round(nav.domainLookupEnd - nav.domainLookupStart),
          tcp: Math.round(nav.connectEnd - nav.connectStart),
          ttfb: Math.round(nav.responseStart - nav.requestStart),
          domLoad: Math.round(nav.domContentLoadedEventEnd - nav.startTime),
          pageLoad: Math.round(nav.loadEventEnd - nav.startTime),
        };
        this.log('info', 'Page Performance', metrics);
        this._pushMetrics(metrics);
      }, 0);
    });
  }

  // ── Web Vitals (LCP, FID, CLS) ─────────────
  _trackWebVitals() {
    // LCP - Largest Contentful Paint
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const lcp = entries[entries.length - 1];
      this.log('info', 'LCP', { value: Math.round(lcp.startTime), rating: lcp.startTime < 2500 ? 'good' : 'poor' });
    }).observe({ type: 'largest-contentful-paint', buffered: true });

    // CLS - Cumulative Layout Shift
    let clsValue = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) clsValue += entry.value;
      }
      this.log('info', 'CLS', { value: clsValue.toFixed(3), rating: clsValue < 0.1 ? 'good' : 'poor' });
    }).observe({ type: 'layout-shift', buffered: true });
  }

  // ── User Behavior ──────────────────────────
  _trackUserBehavior() {
    // Page views
    this.trackPageView(window.location.pathname);

    // SPA navigation (React Router, Vue Router, Next.js)
    const originalPushState = history.pushState;
    history.pushState = (...args) => {
      originalPushState.apply(history, args);
      this.trackPageView(window.location.pathname);
    };
    window.addEventListener('popstate', () => {
      this.trackPageView(window.location.pathname);
    });

    // Click tracking
    document.addEventListener('click', (e) => {
      const el = e.target.closest('button, a, [data-track]');
      if (el) {
        this.log('info', 'Click', {
          element: el.tagName,
          text: el.innerText?.slice(0, 50),
          href: el.href || null,
          track: el.dataset.track || null
        });
      }
    });
  }

  // ── Public Methods ─────────────────────────
  trackPageView(path) {
    this.log('info', 'Page View', { path, referrer: document.referrer });
  }

  trackEvent(name, data = {}) {
    this.log('info', `Event: ${name}`, data);
  }

  setUser(userId) {
    this.userId = userId;
    this.log('info', 'User identified', { userId });
  }

  // ── Send log to Loki ───────────────────────
  log(level, message, data = {}) {
    const entry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      app: this.config.appName,
      env: this.config.environment,
      session: this.sessionId,
      user: this.userId,
      url: window.location.href,
      ...data
    };

    if (this.config.debug) console.log(`[${level.toUpperCase()}]`, message, data);

    fetch(`${this.config.lokiUrl}/loki/api/v1/push`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        streams: [{
          stream: {
            app: this.config.appName,
            level,
            env: this.config.environment
          },
          values: [[String(Date.now() * 1e6), JSON.stringify(entry)]]
        }]
      })
    }).catch(() => {}); // silent fail — never break the app
  }

  // ── Send metrics to Prometheus pushgateway ──
  _pushMetrics(metrics) {
    // Stored in memory — expose via /metrics endpoint in your backend
    window.__frontendMetrics = window.__frontendMetrics || [];
    window.__frontendMetrics.push({ ...metrics, timestamp: Date.now() });
  }

  _generateId() {
    return Math.random().toString(36).slice(2, 11);
  }
}

// Export for all module systems
if (typeof module !== 'undefined') module.exports = { FrontendMonitor };
if (typeof window !== 'undefined') window.FrontendMonitor = FrontendMonitor;
