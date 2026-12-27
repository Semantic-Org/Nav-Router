import '@nav-router/plugins/chunk-reload';
import { createRouter, lazy } from 'nav-router';

// the app that chunk-reload.test.js runs in a frame of its own, with the plugin's own reload

// a view whose file a deploy has taken off the server
const gone = () => Promise.reject(new TypeError('Failed to fetch dynamically imported module'));

window.errors = [];
document.body.innerHTML = '<div id="app"></div>';

await createRouter({
  mount: '#app',
  onError: (error) => window.errors.push(error),
  layout: () => '<a href="/reports">Reports</a><main><slot></slot></main>',
  routes: {
    inbox: { path: '/inbox', view: () => '<h1>Inbox</h1>' },
    reports: { path: '/reports', view: lazy(gone) },
  },
}).start();
