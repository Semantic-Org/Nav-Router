import { hydrate as hydrateRouter } from 'nav-router/hydrate';
import { createSSRApp } from 'vue';

// core's hydrate, with the html taken over by vue and not rendered again. router.hydrating is there from the
// call on, unless that failed, and no view is made before an await
export const hydrate = (router, options) => {
  const hydrated = hydrateRouter(router, options);
  if (router?.hydrating) {
    // the server sent data for each route on its page, so the same routes here are the same page
    const isServed = () => {
      const { activeRoutes } = router.page;
      const { data } = router.hydrating;
      return activeRoutes.length === Object.keys(data).length
        && activeRoutes.every(({ route }) => Object.hasOwn(data, route.id));
    };
    Object.assign(router.hydrating, { createSSRApp, isServed });
  }
  return hydrated;
};
