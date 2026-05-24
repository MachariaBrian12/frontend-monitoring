import { FrontendMonitor } from '../../sdk/monitor.js';

// ── Vue Plugin ─────────────────────────────
export const MonitorPlugin = {
  install(app, options = {}) {
    const monitor = new FrontendMonitor({
      appName: options.appName || 'vue-app',
      environment: import.meta.env.MODE,
      lokiUrl: import.meta.env.VITE_LOKI_URL || 'http://localhost:3100',
      debug: import.meta.env.DEV,
    }).init();

    // Global error handler
    app.config.errorHandler = (error, instance, info) => {
      monitor.log('error', 'Vue Error', {
        error: error.message,
        stack: error.stack,
        info,
        component: instance?.$options?.name
      });
    };

    // Global warning handler
    app.config.warnHandler = (msg, instance, trace) => {
      monitor.log('warn', 'Vue Warning', { msg, trace });
    };

    // Make monitor available in all components
    app.provide('monitor', monitor);
    app.config.globalProperties.$monitor = monitor;

    // Router integration (if using Vue Router)
    if (options.router) {
      options.router.afterEach((to, from) => {
        monitor.trackPageView(to.fullPath);
      });
    }
  }
};

// ── Usage in main.js ───────────────────────
// import { createApp } from 'vue';
// import { MonitorPlugin } from './monitor';
// import router from './router';
//
// const app = createApp(App);
// app.use(MonitorPlugin, { appName: 'my-vue-app', router });
// app.mount('#app');
