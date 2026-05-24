// ── Plain HTML/JS — just drop this in ─────
const monitor = new FrontendMonitor({
  appName: 'vanilla-app',
  environment: 'production',
  lokiUrl: 'http://localhost:3100',
  debug: true,
}).init();

// Track custom events anywhere
monitor.trackEvent('button_click', { buttonId: 'signup' });

// Identify user after login
monitor.setUser('user-123');

// Manual log
monitor.log('info', 'Checkout started', { cartTotal: 99.99 });
