import { resolvePage } from 'nav-router/server';
import { render } from 'svelte/server';

import { SvelteView } from './index.svelte.js';
import Outlet from './outlet.svelte';
import { preparePlace } from './state.js';

export { withRouter } from 'nav-router/server';

const noop = () => {};
const renderError = (error) => error;

// svelte copies the props of a layout on a server, and with them a getter, which hears of a slot that is empty there
SvelteView.prototype.noteOnServer = function(slots) {
  for (const { route } of this.router.page?.activeRoutes ?? []) {
    for (const name of Object.keys(route.rendered.slots)) {
      if (!this.names.includes(name)) {
        Object.defineProperty(slots, name, { get: () => this.noteSlot(name), enumerable: true, configurable: true });
      }
    }
  }
};

const hasFailedSlot = (router) =>
  Boolean(
    router.page?.activeRoutes?.some(({ route }) =>
      Object.values(route.rendered?.slots ?? {}).some((slotView) => slotView?.failed)
    ),
  );

// renders one request at url inside AsyncLocalStorage without touching global router state.
// pass shell (a Svelte component containing <RouterView {router} />) and optional props to wrap the router
export const renderPage = async (url, createApp, { shell, props } = {}) => {
  let place;
  let head = '';

  const renderTree = (router) => {
    if (shell) {
      const shellProps = { router, ...(typeof props === 'function' ? props(router) : props) };
      return render(shell, { props: shellProps, transformError: renderError });
    }
    const top = place.fills.get('children');
    if (!top || top.failed) {
      return { body: '', head: '' };
    }
    return render(Outlet, { props: { view: top }, transformError: renderError });
  };

  const page = await resolvePage(url, createApp, {
    prepare(router) {
      place = preparePlace(router);
      // svelte's server build ships flushSync and $effect.root as no-ops; run synchronously per request
      router.batch = (fn) => fn();
      router.createReaction = (fn) => {
        fn(true);
        return noop;
      };
    },
    render(router) {
      let output = renderTree(router);
      let body = output.body;
      head = output.head ?? '';
      // a named slot that threw inside <svelte:boundary> did not trigger router.failing;
      // re-render once so the layout shows its fallback while resolvePage returns 500
      if (!router.failing && hasFailedSlot(router)) {
        output = renderTree(router);
        body = output.body;
        head = output.head ?? '';
      }
      return body;
    },
  });

  return { ...page, head: page.status === 302 ? '' : head };
};
