import { hydrate as hydrateSolid, render } from '@solidjs/web';
import { hydrate as hydrateRouter } from 'nav-router/hydrate';

import { hasKeys } from './keys.js';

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
      router.screen.hold(router);
    }
    hydrating.hasKeys = (element) => hasKeys(element, '_hk');
    hydrating.takeOver = (top) => {
      // a batch with no page yet
      if (!top?.view.peek()) {
        return;
      }
      delete hydrating.takeOver;
      top.page = isServed(router.page) ? router.page : null;
      top.user = router.user;
      if (!top.isWaiting && hydrating.dom && !top.end) {
        assertScript();
        // solid can load the page's own lazy() components first, and a click can come before they are there
        top.end = hydrateSolid(() => top.take(router), top.element);
      }
    };
  }
  return hydrated;
};

// the app around a RouterView, the same function renderPage() was given. the router starts first, and its page
// waits for the RouterView. where it isn't the page the server drew, or it's for somebody else, all of it is
// rendered new, since solid wouldn't compare the two
const hydrateShell = async (router, shell, options) => {
  const { config, navigator, screen } = router;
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
  screen.end = waiting;
  try {
    await takeOver(router, { ...options, mount: false });
    if (screen.end === waiting) {
      const { top } = screen;
      const { page, user } = router;
      const isServed = top.page === page && top.user === user && hasKeys(element, '_hk');
      if (isServed) {
        assertScript();
      }
      else {
        element.replaceChildren();
        Object.assign(top, { page, user });
      }
      const end = (isServed ? hydrateSolid : render)(() => shell(router), element);
      const isStopped = screen.end !== waiting;
      screen.end = end;
      // a shell that stops the router as it comes up goes with it
      if (isStopped) {
        router.stop();
      }
      else {
        router.flush();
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
