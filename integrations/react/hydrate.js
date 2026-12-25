import { View } from 'nav-router';
import { hydrate as hydrateRouter } from 'nav-router/hydrate';
import { createElement, Fragment, useLayoutEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot, hydrateRoot } from 'react-dom/client';

import { makePlace, Root, rootViews } from './internal.js';

// what a RouterView renders its page in. react leaves html it has nothing to compare with where it is, and
// attributes that differ as they are. so when the router is on another page than the server's by then, as
// when a guard here sent somebody to sign in, an element the server didn't send makes react clear it all.
// it goes before anything is painted
const makeFrame = (router, served) => ({ children }) => {
  const [isOther, setOther] = useState(() => router.page !== served);
  useLayoutEffect(() => setOther(false), []);
  return createElement(Fragment, null, isOther && createElement('router-view'), children);
};

// takes over the page a server rendered: await hydrate(app, { data }). the views are made first and
// shown after, so react reads the router as it was when the server read it. with { mount: false } the
// app then renders its RouterView, which shows them
export const hydrate = async (router, { data = {}, mount = router.config.mount, ...options } = {}) => {
  if (router.navigator.attached) {
    throw new Error('hydrate: the router has started already. call hydrate() once, in place of start()');
  }
  const { config } = router;
  const target = mount !== false && View.prototype.findSlot.call({ router });
  const place = makePlace(router);
  // the server's page is react's to take over, so the router is told of no mount
  const configured = config.mount;
  const loaded = hydrateRouter(router, { ...options, data, mount: false });
  config.mount = configured;

  const rootOptions = { onUncaughtError: (error) => router.onError(error) };
  const shown = new Promise((resolve) => place.waiting.push(resolve));
  // for a page the server didn't render. its own stays in the mount until react draws over it
  const newRoot = {
    render(page) {
      if (target) {
        place.root = createRoot(target, rootOptions);
        place.root.render(page);
      }
      else {
        place.root = null;
        rootViews.delete(place);
        place.shown();
      }
    },
    unmount() {},
  };

  // somebody may go to another page before this one is ready, which then isn't waited for
  // there is no signal yet when a plugin's start() does something first
  const signal = router.initialAbort?.signal ?? {};
  const overtaken = new Promise((resolve) => {
    signal.onabort = () => {
      place.root = newRoot;
      rootViews.add(place);
      resolve();
    };
  });
  await Promise.race([loaded, overtaken]);
  signal.onabort = null;

  // the server sent data for each route on its page. with others here, a guard that refuses or a load
  // that failed there, it is another page. an empty mount or a placeholder had none
  const activeRoutes = signal.aborted ? [] : router.page?.activeRoutes ?? [];
  const isSamePage = activeRoutes.length === Object.keys(data).length
    && activeRoutes.every(({ route }) => Object.hasOwn(data, route.id));
  if (!target) {
    place.view = makeFrame(router, isSamePage && router.page);
  }
  if (target && !signal.aborted) {
    // at once, since a page that changes before react has taken it over is thrown away and drawn again
    flushSync(() => {
      const page = createElement(Root, { view: place });
      if (isSamePage && target.hasChildNodes()) {
        place.root = hydrateRoot(target, page, rootOptions);
      }
      else {
        newRoot.render(page);
      }
      rootViews.add(place);
    });
  }
  if (target || signal.aborted) {
    await shown;
  }
  return router;
};
