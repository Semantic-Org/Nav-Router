import { hydrate as hydrateRouter } from 'nav-router/hydrate';
import { hydrate as hydrateSolid, render } from 'solid-js/web';

import { hasKeys } from '../keys.js';
import { holdPlace, places, shells } from './places.js';

// solid keeps what a server sent under this name, from the script in renderPage()'s head
const assertScript = () => {
  if (!globalThis._$HY) {
    throw new Error(
      "hydrate: this page has no hydration script. Put the `head` from renderPage() in the document's <head>",
    );
  }
};

// core's hydrate, with the html taken over by solid and not rendered again
// router.hydrating is there from the call on, unless that failed, and no view is made before an await
const takeOver = (router, options) => {
  const hydrated = hydrateRouter(router, options);
  const { hydrating } = router ?? {};
  if (hydrating) {
    const { data } = hydrating;
    // the server sent data for each route on its page, so the same routes here are the same page
    const isServed = ({ activeRoutes }) =>
      activeRoutes.length === Object.keys(data).length
      && activeRoutes.every(({ route }) => Object.hasOwn(data, route.id));

    if (router.config.mount === false) {
      holdPlace(router);
    }
    hydrating.hasKeys = (element) => hasKeys(element, 'data-hk');
    hydrating.takeOver = () => {
      const place = places.get(router);
      const { open, target } = hydrating;
      if (place?.peek()) {
        place.page = isServed(router.page) ? router.page : null;
        place.user = router.user;
      }
      else if (open) {
        assertScript();
        // solid empties the element of whatever isn't returned here, on a page it has hydrated before
        hydrateSolid(() => {
          open();
          return [...target.childNodes];
        }, target);
      }
      // a batch with no page yet
      else {
        return;
      }
      delete hydrating.takeOver;
    };
  }
  return hydrated;
};

// the app around a RouterView, the same function renderPage() was given. the router starts first, and its page
// waits for the RouterView. where it isn't the page the server drew, or it's for somebody else, all of it is
// rendered new, since solid wouldn't compare the two
const hydrateShell = async (router, shell, options) => {
  const { config, navigator } = router;
  const { mount } = config;
  if (navigator.attached) {
    throw new Error('hydrate: the router has started already, so call it in place of `start()`');
  }
  const element = typeof mount === 'string' ? document.querySelector(mount) : mount;
  if (!element) {
    throw new Error(`hydrate: nothing on the page matches the mount '${mount}'`);
  }
  // stop() takes this away while there is no shell yet, which says that it was called
  const waiting = () => {};
  shells.set(router, waiting);
  try {
    await takeOver(router, { ...options, mount: false });
    if (shells.get(router) === waiting) {
      const place = places.get(router);
      const { page, user } = router;
      const isServed = place.page === page && place.user === user && hasKeys(element, 'data-hk');
      if (isServed) {
        assertScript();
      }
      else {
        element.replaceChildren();
        Object.assign(place, { page, user });
      }
      const end = (isServed ? hydrateSolid : render)(() => shell(router), element);
      const isStopped = shells.get(router) !== waiting;
      shells.set(router, end);
      // a shell that stops the router as it comes up goes with it
      if (isStopped) {
        router.stop();
      }
    }
  }
  catch (error) {
    router.stop();
    throw error;
  }
  finally {
    // for a start() after stop(), which shows the page at the mount
    config.mount = mount;
  }
  return router;
};

export const hydrate = (router, { shell, ...options } = {}) =>
  shell && router?.config ? hydrateShell(router, shell, options) : takeOver(router, options);
