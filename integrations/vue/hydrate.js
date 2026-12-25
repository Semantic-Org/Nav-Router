import { hydrate as hydrateRouter } from 'nav-router/hydrate';
import { createSSRApp } from 'vue';

// core's hydrate, with the html taken over by vue and not rendered again. router.hydrating is there from the
// call on, unless that failed, and no view is made before an await
const takeOver = (router, options) => {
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

// with a shell the vue app is the caller's own, as in renderPage(), and stands where the router's mount says
export const hydrate = async (router, { shell, ...options } = {}) => {
  if (!shell || !router) {
    return takeOver(router, options);
  }
  if (router.navigator.attached) {
    throw new Error('hydrate: the router has started already, so call it in place of `start()`');
  }
  const { mount } = router.config;
  const target = typeof mount === 'string' ? document.querySelector(mount) : mount;
  if (!target) {
    throw new Error(`hydrate: nothing on the page matches the mount '${mount}'`);
  }
  // made first, so nothing comes between the router's page and the app that shows it
  const app = await shell(router);
  let served = null;
  const started = takeOver(router, { ...options, mount: false });
  if (router.hydrating) {
    const { adopt, isServed } = router.hydrating;
    router.hydrating.adopt = (activeRoutes) => {
      adopt(activeRoutes);
      served = isServed() ? router.page : null;
    };
  }
  try {
    await started;
    // html of another page than this one is cleared: vue would keep its fixed text and its attributes
    if (!served || router.page !== served) {
      target.replaceChildren();
    }
    router.app = app;
    app.mount(target);
  }
  finally {
    // away only until the RouterView has its place, so a start() after stop() finds it again
    router.config.mount = mount;
  }
  return router;
};
