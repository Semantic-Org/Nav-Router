import { View } from 'nav-router';
import { hydrate as hydrateRouter } from 'nav-router/hydrate';
import { h, hydrate as preactHydrate, render } from 'preact';

import { flush, makePlace, notifyReaders, Outlet, places, roots, shells } from './internal.js';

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
    notifyReaders();
  });
};

// takes over the page a server rendered: await hydrate(app, { data }). the views are made first and
// shown after, so preact reads the router as it was when the server read it. with { shell } the app
// around <RouterView router={app} /> is hydrated at the router's mount, and unmounted on stop()
export const hydrate = async (router, { data = {}, shell, mount = router?.config?.mount, ...options } = {}) => {
  if (!router?.config) {
    return hydrateRouter(router, options);
  }
  if (router.navigator.attached) {
    throw new Error('hydrate: the router has started already. call hydrate() once, in place of start()');
  }
  const { config } = router;
  const configured = config.mount;
  if (!shell && mount !== undefined) {
    config.mount = mount;
  }
  const target = config.mount !== false && View.prototype.findSlot.call({ router, ancestors: [] });
  if (shell && !target) {
    throw new Error(`hydrate: nothing on the page matches the mount '${config.mount}'`);
  }
  if (target && roots.has(target)) {
    render(null, target);
    roots.delete(target);
  }
  if (shells.get(router)) {
    render(null, shells.get(router));
    shells.delete(router);
  }

  const place = makePlace(router);
  if (shell || !target) {
    place.served = NONE;
    place.user = NONE;
  }
  if (shell) {
    shells.set(router, null);
  }
  const sent = Object.keys(data);
  const loaded = hydrateRouter(router, { ...options, data, mount: false });
  if (!shell) {
    config.mount = mount === false ? false : configured;
  }

  const { adopt } = router.hydrating ?? {};
  if (adopt) {
    router.hydrating.adopt = (routes) => {
      adopt(routes);
      const isSame = routes.length === sent.length && routes.every(({ route }) => Object.hasOwn(data, route.id));
      if (shell || !target) {
        place.served = isSame ? router.page : NONE;
        place.user = router.user;
      }
    };
  }

  const mountShell = (hydrateDom) => {
    if (!shells.has(router)) {
      return;
    }
    place.served = router.page;
    place.user = router.user;
    try {
      const tree = shell(router);
      shells.set(router, target);
      flush(() => {
        if (hydrateDom) {
          preactHydrate(tree, target);
        }
        else {
          target.replaceChildren();
          render(tree, target);
        }
        notifyReaders();
      });
    }
    catch (error) {
      shells.delete(router);
      places.set(router, null);
      router.stop();
      throw error;
    }
  };

  const signal = router.initialAbort?.signal;
  let aborted = false;
  const onAbort = () => {
    aborted = true;
    if (shell) {
      if (!shells.has(router) || !router.navigator.attached) {
        shells.delete(router);
        if (places.get(router) === place) {
          places.delete(router);
        }
        return;
      }
      const unsub = place.subscribe(() => {
        unsub();
        mountShell(false);
      });
      return;
    }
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

    if (shell) {
      if (aborted || signal?.aborted || !shells.has(router)) {
        return router;
      }
      const activeRoutes = router.page?.activeRoutes ?? [];
      const isSamePage = Boolean(router.page)
        && place.served === router.page
        && place.user === router.user
        && activeRoutes.length === sent.length
        && activeRoutes.every(({ route }) => Object.hasOwn(data, route.id));
      mountShell(isSamePage && target.hasChildNodes());
      return router;
    }
  }
  catch (error) {
    if (shell) {
      shells.delete(router);
      if (places.get(router) === place) {
        places.delete(router);
      }
    }
    throw error;
  }
  finally {
    signal?.removeEventListener('abort', onAbort);
    if (shell) {
      config.mount = configured;
    }
  }

  if (!target) {
    notifyReaders();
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
      notifyReaders();
    });
  }
  else {
    mountFresh(router, place, target);
  }
  return router;
};
