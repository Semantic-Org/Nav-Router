import { hydrate as coreHydrate } from 'nav-router/hydrate';
import { hydrate as svelteHydrate, mount as svelteMount } from 'svelte';

import Outlet from './outlet.svelte';
import { hydrators, preparePlace } from './state.js';

// standalone helper so client-only SPAs that never import hydrate() pay zero bytes for svelte's hydrate()
export const hydrate = async (router, options = {}) => {
  if (!router) {
    return coreHydrate(router, options);
  }
  if (options.mount === false || router.config.mount === false) {
    const sent = Object.keys(options.data ?? {});
    const place = preparePlace(router);
    const hydrated = coreHydrate(router, options);
    const { adopt } = router.hydrating ?? {};
    let served = null;
    // svelte trusts html it takes over, so only the page the server drew is taken over, and not a later one of
    // the same route. any other waits until the shell is up
    if (adopt) {
      router.hydrating.adopt = (routes) => {
        adopt(routes);
        const isSame = routes.length === sent.length && routes.every(({ route }) => sent.includes(route.id));
        served = isSame ? router.page : null;
      };
    }
    place.isServed = () => served !== null && router.page === served;
    return hydrated;
  }
  hydrators.set(router, (view, target) => {
    const mountView = router.hydrating?.dom ? svelteHydrate : svelteMount;
    view.app = mountView(Outlet, { target, props: { view } });
  });
  try {
    return await coreHydrate(router, options);
  }
  finally {
    hydrators.delete(router);
  }
};
