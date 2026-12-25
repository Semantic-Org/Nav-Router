import { Router } from 'nav-router';

import { needRouter } from './need-router.js';

let isInstalled = false;

// adds router.preload(), which warms one route's view chunks by hand. listening for a hover or a touch is
// the plugin's own path, preload-intent.js
export const install = () => {
  if (isInstalled) {
    return;
  }
  isInstalled = true;

  Router.prototype.preloadViews = function(matched) {
    return Promise.all(matched.routes.map((route) => this.resolveRouteView(route)));
  };

  // nothing is returned because nothing was decided
  Router.prototype.preload = async function(target, args = {}) {
    const matched = this.match(this.href(target, args));
    if (matched) {
      await this.preloadViews(matched);
    }
  };
};

export const preload = (target, args) => {
  install();
  return needRouter('preload').preload(target, args);
};
