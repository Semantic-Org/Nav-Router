import { View } from 'nav-router';
import { hydrate as hydrateRouter } from 'nav-router/hydrate';
import { h, hydrate as preactHydrate, render } from 'preact';

import { flush, makePlace, Outlet, places, roots, tellReaders } from './internal.js';

const NONE = {};

const mountFresh = (router, place, target) => {
  if (places.get(router) === place) {
    places.delete(router);
  }
  place.waiting = false;
  place.mount = target;
  for (const child of Object.values(place.fills)) {
    child.target = target;
  }
  roots.set(target, place);
  flush(() => {
    target.replaceChildren();
    render(h(Outlet, { view: place }), target);
    tellReaders();
  });
};

// takes over the page a server rendered: await hydrate(app, { data }). the views are made first and
// shown after, so preact reads the router as it was when the server read it. with { mount: false } the
// app then hydrates its own tree containing <RouterView router={app} />
export const hydrate = async (router, { data = {}, mount = router?.config?.mount, ...options } = {}) => {
  if (!router?.config) {
    return hydrateRouter(router, options);
  }
  if (router.navigator.attached) {
    throw new Error('hydrate: the router has started already. call hydrate() once, in place of start()');
  }
  const { config } = router;
  const configured = config.mount;
  if (mount !== undefined) {
    config.mount = mount;
  }
  const target = config.mount !== false && View.prototype.findSlot.call({ router });
  if (target && roots.has(target)) {
    render(null, target);
    roots.delete(target);
  }
  const place = makePlace(router);
  if (!target) {
    place.served = NONE;
    place.user = NONE;
  }
  const sent = Object.keys(data);
  const loaded = hydrateRouter(router, { ...options, data, mount: false });
  config.mount = mount === false ? false : configured;

  const { adopt } = router.hydrating ?? {};
  if (adopt) {
    router.hydrating.adopt = (routes) => {
      adopt(routes);
      const isSame = routes.length === sent.length && routes.every(({ route }) => Object.hasOwn(data, route.id));
      if (!target) {
        place.served = isSame ? router.page : NONE;
        place.user = router.user;
      }
    };
  }

  const signal = router.initialAbort?.signal;
  let aborted = false;
  const onAbort = () => {
    aborted = true;
    if (target) {
      if (!router.navigator.attached) {
        if (places.get(router) === place) {
          places.delete(router);
        }
        return;
      }
      const unsub = place.subscribe(() => {
        unsub();
        mountFresh(router, place, target);
      });
    }
  };
  signal?.addEventListener('abort', onAbort, { once: true });
  try {
    await (signal
      ? Promise.race([
        loaded,
        new Promise((resolve) => signal.addEventListener('abort', resolve, { once: true })),
      ])
      : loaded);
  }
  finally {
    signal?.removeEventListener('abort', onAbort);
  }

  if (!target) {
    tellReaders();
    return router;
  }

  if (aborted || signal?.aborted) {
    return router;
  }

  const activeRoutes = router.page?.activeRoutes ?? [];
  const isSamePage = Boolean(router.page)
    && activeRoutes.length === sent.length
    && activeRoutes.every(({ route }) => Object.hasOwn(data, route.id));

  if (isSamePage && target.hasChildNodes()) {
    places.delete(router);
    place.waiting = false;
    place.mount = target;
    for (const child of Object.values(place.fills)) {
      child.target = target;
    }
    roots.set(target, place);
    flush(() => {
      preactHydrate(h(Outlet, { view: place }), target);
      tellReaders();
    });
  }
  else {
    mountFresh(router, place, target);
  }
  return router;
};
