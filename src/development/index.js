// nav-router's development entry: the same router plus its warnings
import { watchAccess } from './advice.js';

import { getRouter } from '../helpers/router.js';
import * as core from '../index.js';

export * from '../index.js';

// checked at call time and never added to Router.prototype, so app.preload?.() still detects the plugin
// and the plugin works whichever loads first. a helper called before start() says so
const needRouter = (name, fn, { method, specifier } = {}) => (...args) => {
  const instance = getRouter();
  if (!instance) {
    const hint = method ? `, or call it on your router, as in \`app.${method}()\`` : '';
    throw new TypeError(`\`${name}()\` was called before a router started. Call \`start()\` first${hint}`);
  }
  if (specifier && !instance[method]) {
    throw new TypeError(`\`${name}()\` needs its plugin. Add \`import '${specifier}'\``);
  }
  return fn(...args);
};

export const href = needRouter('href', core.href, { method: 'href' });
export const urlFor = needRouter('urlFor', core.urlFor, { method: 'urlFor' });
export const url = needRouter('url', core.url, { method: 'url' });
export const match = needRouter('match', core.match, { method: 'match' });
export const navigate = needRouter('navigate', core.navigate, { method: 'navigate' });
export const replace = needRouter('replace', core.replace);
export const reload = needRouter('reload', core.reload, { method: 'reload' });
export const back = needRouter('back', core.back, { method: 'back' });
export const forward = needRouter('forward', core.forward, { method: 'forward' });
export const traverseTo = needRouter('traverseTo', core.traverseTo, { method: 'traverseTo' });
export const isActive = needRouter('isActive', core.isActive);
export const isCurrent = needRouter('isCurrent', core.isCurrent);
export const canAccess = needRouter('canAccess', watchAccess(core.canAccess));
export const update = needRouter('update', core.update);

export const preload = needRouter('preload', core.preload, {
  method: 'preload',
  specifier: '@nav-router/plugins/preload-intent',
});
export const confirmLeave = needRouter('confirmLeave', core.confirmLeave, {
  method: 'confirmLeave',
  specifier: '@nav-router/plugins/confirm-leave',
});
export const sitemap = needRouter('sitemap', core.sitemap, {
  method: 'sitemap',
  specifier: '@nav-router/plugins/sitemap',
});
