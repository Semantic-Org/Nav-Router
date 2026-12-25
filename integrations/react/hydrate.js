import { View } from 'nav-router';
import { hydrate as hydrateRouter } from 'nav-router/hydrate';
import { createElement } from 'react';
import { flushSync } from 'react-dom';
import { createRoot, hydrateRoot } from 'react-dom/client';

import { makePlace, Root, rootViews, shells } from './internal.js';

// takes over the page a server rendered: await hydrate(app, { data }). the views are made first and
// shown after, so react reads the router as it was when the server read it. with a shell, the function that
// was given to renderPage(), the app around the RouterView is mounted too, and leaves with the router.
// everything else is an option of react's own root
export const hydrate = async (router, { data = {}, url, shell, ...options } = {}) => {
  if (router.navigator.attached) {
    throw new Error('hydrate: the router has started already. call hydrate() once, in place of start()');
  }
  const { config } = router;
  if (config.mount === false) {
    throw new Error("hydrate: the router needs a `mount`, the element that has the server's page");
  }
  const target = View.prototype.findSlot.call({ router, ancestors: [] });
  const place = makePlace(router);
  // the server's page is react's to take over, so the router is told of no mount
  const { mount } = config;
  const loaded = hydrateRouter(router, { data, url, mount: false });
  config.mount = mount;

  const shown = new Promise((resolve) => place.waiting.push(resolve));
  // takes over the page the server sent, or draws one it didn't. that one stays in the mount until react draws
  // over it. with a shell the RouterView in it shows the place, and the root's errors are the app's
  const draw = (page, isServed) => {
    const content = shell ? shell(router) : page;
    const rootOptions = shell ? options : { onUncaughtError: (error) => router.onError(error), ...options };
    const root = isServed ? hydrateRoot(target, content, rootOptions) : createRoot(target, rootOptions);
    if (shell) {
      place.root = null;
      rootViews.delete(place);
      shells.set(router, root);
      // a shell may show its RouterView later, or not at all
      Promise.resolve().then(() => place.shown());
    }
    else {
      place.root = root;
      rootViews.add(place);
    }
    if (!isServed) {
      root.render(content);
    }
  };

  // somebody may go to another page before this one is ready, which then isn't waited for
  // there is no signal yet when a plugin's start() does something first
  const signal = router.initialAbort?.signal ?? {};
  const overtaken = new Promise((resolve) => {
    signal.onabort = () => {
      place.root = { render: draw, unmount() {} };
      rootViews.add(place);
      resolve();
    };
  });
  await Promise.race([loaded, overtaken]);
  signal.onabort = null;

  if (!signal.aborted) {
    // the server sent data for each route on its page. with others here, a guard that refuses or a load
    // that failed there, it is another page. an empty mount or a placeholder had none
    const activeRoutes = router.page?.activeRoutes ?? [];
    const isServed = target.hasChildNodes()
      && activeRoutes.length === Object.keys(data).length
      && activeRoutes.every(({ route }) => Object.hasOwn(data, route.id));
    // at once, since a page that changes before react has taken it over is thrown away and drawn again
    try {
      flushSync(() => draw(createElement(Root, { view: place }), isServed));
    }
    catch (error) {
      router.stop();
      throw error;
    }
  }
  await shown;
  return router;
};
