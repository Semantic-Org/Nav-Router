// an example's files, read at build: every file in its folder but example.md, as text
const RAW = import.meta.glob('../content/examples/*/*', { query: '?raw', import: 'default', eager: true });

// every example runs under the playground's own path, a sandbox detail the example's code shouldn't
// carry: this module, imported first and folded away in app.js, makes that path the router's base
// before routes.js creates the router
const SANDBOX = `import { Router } from 'nav-router';

Router.defaults.base = new URL('.', import.meta.url).pathname.replace(/\\/$/, '');

// the preview's address bar knows the first page by its slash, which a link to it leaves out
const { prependBase } = Router.prototype;
Router.prototype.prependBase = function(path) {
  return path === '/' ? \`\${this.config.base}/\` : prependBase.call(this, path);
};

// an error the router caught is told under the preview as well, and not in the console alone
Router.defaults.onError = (error) => reportError(error);
`;

// says whose routes useView(), href() and navigate() are typed by, so a name or a param is offered as it is
// typed. in no tab, and only where typescript compiles the example's jsx anyway
const REGISTER = `import type { router } from './router.jsx';

declare module 'nav-router' {
  interface Register {
    router: typeof router;
  }
}
`;

export function filesFor(slug) {
  const files = { 'sandbox.js': SANDBOX };
  for (const [path, content] of Object.entries(RAW)) {
    const [, folder, name] = path.match(/examples\/([^/]+)\/([^/]+)$/) ?? [];
    if (folder === slug && name !== 'example.md') { files[name] = content; }
  }
  return files['router.jsx'] ? { ...files, 'register.ts': REGISTER } : files;
}
