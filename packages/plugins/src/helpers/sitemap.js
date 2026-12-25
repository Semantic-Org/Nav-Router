import { Router } from 'nav-router';
import { each, isString } from 'nav-router/internal/utils';

import { needRouter } from './need-router.js';

let isInstalled = false;

// every route in the tree as a page a crawler or a generator can read. paths keep their patterns,
// so a generator expands the params it knows. adds router.sitemap()
export const install = () => {
  if (isInstalled) {
    return;
  }
  isInstalled = true;

  Router.prototype.sitemap = function() {
    const pages = [];
    const walk = (route) => {
      pages.push({
        name: route.name ?? null,
        path: this.prependBase(route.path),
        type: route.isIndex ? 'index' : (route.isSection ? 'section' : 'route'),
        title: isString(route.title) ? route.title : null,
        permission: route.permission !== undefined,
        redirect: route.redirect ?? null,
      });
      each(route.children, walk);
    };
    walk(this.root);
    return pages;
  };
};

export const sitemap = () => {
  install();
  return needRouter('sitemap').sitemap();
};
