import { hydrate as hydrateRouter } from 'nav-router/hydrate';
import { hydrate as hydrateSolid } from 'solid-js/web';

import { holdPlace, places } from './places.js';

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
export const hydrate = (router, options = {}) => {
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
