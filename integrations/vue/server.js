import { resolvePage } from 'nav-router/server';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { noteReads, RouterView, VueView } from './index.js';

export * from 'nav-router/server';

// vue writes the props of every component into a warning, and ours hold the router: 3,000 lines in a terminal
const warn = (message, instance, trace) => console.warn(`[Vue warn]: ${message}\n${trace}`);

// the vue app a page is rendered in: the caller's own, with a RouterView in it, or one that holds the page
// alone, as the router makes at its mount
const createServerApp = async (router, shell) => {
  const app = shell ? await shell(router) : createSSRApp({ render: () => h(RouterView, { router }) });
  if (!shell) {
    router.config.setupApp?.(app);
  }
  app.config.warnHandler ??= warn;
  // vue mounts nothing on a server, so what a layout reads is noted as it is created
  app.mixin({
    beforeCreate() {
      const view = this.$parent?.$props.view;
      if (view instanceof VueView) {
        noteReads(view, this.$slots);
      }
    },
  });
  // in production vue would log an error outside the RouterView and go on, and half a page would be a 200
  app.config.throwUnhandledErrorInProduction = true;
  return app;
};

export const renderPage = (url, createRouter, { shell } = {}) =>
  resolvePage(url, createRouter, { render: async (router) => renderToString(await createServerApp(router, shell)) });
