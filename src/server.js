import { AsyncLocalStorage } from 'node:async_hooks';

import { ComponentView, placeSlots } from './component-view.js';
import { setRouter, setRouterScope } from './helpers/router.js';
import { each, isFunction, noop } from './internal-helpers/utils.js';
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
  fills = {};
  raw = '';

  findSlot() {
    return this.parent ?? this.router;
  }

  create({ view, context }) {
    const result = isFunction(view) ? view(context) : view;
    this.raw = result == null ? '' : String(result);
    if (this.parent instanceof ServerDomView) {
      (this.parent.fills[this.slot ?? ''] ??= []).push(this);
    }
    else {
      this.router.top = this;
    }
  }

  destroy() {
    if (this.parent instanceof ServerDomView) {
      const key = this.slot ?? '';
      if (this.parent.fills[key]) {
        this.parent.fills[key] = this.parent.fills[key].filter((child) => child !== this);
      }
    }
    else if (this.router.top === this) {
      this.router.top = null;
    }
    this.destroyed = true;
  }

  toHtml() {
    return this.raw.replace(SLOT_TAG, (_, attrs = '', fallback = '') => {
      const match = SLOT_NAME.exec(attrs);
      const name = match ? (match[1] ?? match[2] ?? match[3] ?? '') : '';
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
  const ViewClass = CustomView ?? (!router.constructor.View ? ServerDomView : null);
  if (ViewClass) {
    router.createView = ({ view, placement, context }) => new ViewClass({ router, view, placement }).start(context);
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
    target.fail(error);
  }
  else {
    router.onError(error, leaf && router.contextFor(leaf, router.page));
  }
};

// a browser begins with a slot in the outermost layout. for each that the html has closer, the route whose layout shows it
const getSlots = (router) => {
  const slots = {};
  each(router.page?.activeRoutes, ({ route: { rendered } }) => {
    each(rendered?.slots, (view, slot) => {
      const layout = view instanceof ComponentView && view.findLayout();
      if (layout && layout !== view.ancestors.at(-1) && !layout.route.slots[slot]) {
        slots[slot] = layout.route.id;
      }
    });
  });
  return slots;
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
          : (router.top instanceof ServerDomView ? router.top.toHtml() : '');
      let html = '';
      let renderFailed = false;
      try {
        html = await renderHtml();
        // a layout says which slots it has a place for only as it renders, so a view that belongs closer is on the page
        // in a second go
        const moved = await Promise.all(placeSlots(router));
        if (moved.length) {
          html = await renderHtml();
        }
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
      // beside the routes, and only on a page that needs it. hydrate() takes it out again
      const slots = getSlots(router);
      if (Object.keys(slots).length) {
        data.$slots = slots;
      }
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
