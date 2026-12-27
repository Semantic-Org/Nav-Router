import { AsyncLocalStorage } from 'node:async_hooks';

import { setRouter, setRouterScope } from './helpers/router.js';
import { isArray, isFunction, noop } from './internal-helpers/utils.js';
import { Router } from './router.js';
import { View } from './view.js';

const store = new AsyncLocalStorage();
setRouterScope(() => store.getStore());

export const withRouter = (router, fn) =>
  isFunction(router) && !fn ? store.run({ router: null }, router) : store.run({ router }, fn);

const STATUS_CODES = {
  ok: 200,
  redirect: 302,
  forbidden: 403,
  notFound: 404,
  error: 500,
};

const SLOT_TAG = /<slot\b((?:[^>"']|"[^"]*"|'[^']*')*?)(?:\/>|>([\s\S]*?)<\/slot>)/gi;
const SLOT_NAME = /(?:^|\s)name\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"'/]+))/i;

export class ServerDomView extends View {
  static updatesInPlace = false;

  // the views in each slot, by slot name
  fills = {};
  raw = '';

  create({ view, context }) {
    const result = isFunction(view) ? view(context) : view;
    this.raw = isArray(result) ? result.flat(Infinity).filter(Boolean).join('') : String(result ?? '');
  }

  // a slot goes to the nearest layout, whether or not its markup has it
  findLayout() {
    return this.parent ?? this.router;
  }

  fillSlot(name, view) {
    (this.fills[name] ??= []).push(view);
  }

  emptySlot(name, view) {
    this.fills[name] = (this.fills[name] ?? []).filter((child) => child !== view);
  }

  toHtml() {
    // the router's root view has no markup of its own, so its html is that of the views in its default slot
    if (this === this.router.rootView) {
      return (this.fills.default ?? []).map((child) => child.toHtml()).join('');
    }
    return this.raw.replace(SLOT_TAG, (_, attrs = '', fallback = '') => {
      const match = SLOT_NAME.exec(attrs);
      const name = (match && (match[1] ?? match[2] ?? match[3])) || 'default';
      const filled = this.fills[name];
      if (!filled?.length) {
        return `<slot${attrs}>${fallback}</slot>`;
      }
      const fb = fallback ? ` data-fallback="${fallback.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"` : '';
      return `<slot${attrs}${fb}>${filled.map((child) => child.toHtml()).join('')}</slot>`;
    });
  }
}

const clearLifecycleHooks = (route) => {
  route.onCreated = route.onUpdated = route.onDestroyed = null;
  if (route.indexRoute) {
    clearLifecycleHooks(route.indexRoute);
  }
  for (const child of route.children) {
    clearLifecycleHooks(child);
  }
};

// configures a per-request router for server execution so browser-only attach, loading timers,
// and DOM lifecycle hooks stay out of client bundles
export const prepareServerRouter = (router, { url, View: CustomView, prepare } = {}) => {
  let redirectedTo = null;
  if (url != null) {
    router.navigator.entry = { url: String(url), key: null, id: null };
  }
  router.config.attachGlobal = false;
  if (!prepare) {
    router.config.mount = false;
  }
  router.onRender = null;
  router.navigator.attach = noop;
  router.navigator.deferNavigate = (location) => {
    redirectedTo = location;
  };
  const baseGetStatusView = router.getStatusView;
  router.getStatusView = function(route, status) {
    return status === 'loading' ? null : baseGetStatusView.call(this, route, status);
  };
  clearLifecycleHooks(router.root);
  // the kind of view for this request, and a root view of that kind
  const ViewClass = CustomView ?? (!router.View ? ServerDomView : null);
  if (ViewClass) {
    router.View = ViewClass;
    router.rootView = new ViewClass({ router, view: null, placement: {} });
  }
  return () => redirectedTo ?? (router.page?.status === 'redirect' ? router.page.redirect : null);
};

const hasViewError = (router) =>
  Boolean(
    router.mountView?.retry
      || router.page?.activeRoutes?.some(({ route }) =>
        route.rendered?.view?.retry
        || route.rendered?.layout?.retry
        || Object.values(route.rendered?.slots ?? {}).some((slotView) => slotView?.retry)
      ),
  );

const failActiveView = (router, error) => {
  const leaf = router.page?.activeRoutes?.at(-1)?.route;
  const target = leaf?.rendered?.view ?? leaf?.rendered?.layout ?? router.mountView;
  if (target && !target.failed) {
    target.errored(error);
  }
  else {
    router.onError(error, leaf && router.contextFor(leaf, router.page));
  }
};

// runs a per-request router at url inside AsyncLocalStorage without touching global router state.
// integrations pass prepare(router) and render(router) callbacks to serialize framework trees
export const resolvePage = (url, createApp, { View: CustomView, prepare, render } = {}) => {
  if (!isFunction(createApp)) {
    return Promise.reject(new TypeError('renderPage: pass a function that creates a new router for each request'));
  }
  return store.run({ router: null }, async () => {
    const router = await createApp();
    setRouter(router);
    const getRedirect = prepareServerRouter(router, { url, View: CustomView, prepare });
    await prepare?.(router);
    try {
      await router.start({ url });
      const redirect = getRedirect();
      if (redirect) {
        return {
          status: 302,
          location: redirect,
          title: '',
          html: '',
          data: {},
          router,
        };
      }
      const renderHtml = () =>
        render
          ? render(router)
          : (router.rootView instanceof ServerDomView ? router.rootView.toHtml() : '');
      let html = '';
      let renderFailed = false;
      try {
        html = await renderHtml();
      }
      catch (error) {
        renderFailed = true;
        failActiveView(router, error);
      }
      // a render that waits for something ends after the error view is made, so the views are asked as well
      if (router.failing || hasViewError(router)) {
        renderFailed = true;
        await router.failing;
        try {
          html = await renderHtml();
        }
        catch {
          html = '';
        }
      }
      if (hasViewError(router)) {
        renderFailed = true;
      }
      const { page } = router;
      const data = Object.fromEntries(
        (page?.activeRoutes ?? []).map(({ route, data: routeData }) => [route.id, routeData]),
      );
      return {
        status: renderFailed ? 500 : (STATUS_CODES[page?.status] ?? 200),
        location: null,
        title: page?.title ?? '',
        html,
        data,
        router,
      };
    }
    finally {
      router.stop();
    }
  });
};

export const renderPage = (url, createApp, options) => resolvePage(url, createApp, options);
