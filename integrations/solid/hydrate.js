import { hydrate as hydrateSolid } from '@solidjs/web';
import { hydrate as hydrateRouter } from 'nav-router/hydrate';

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
      router.screen.hold();
    }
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
