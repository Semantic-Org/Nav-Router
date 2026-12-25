import { hydrate as coreHydrate } from 'nav-router/hydrate';
import { hydrate as svelteHydrate, mount as svelteMount } from 'svelte';

import Outlet from './outlet.svelte';
import { hydrators, places, preparePlace, shells } from './state.js';

// standalone helper so client-only SPAs that never import hydrate() pay zero bytes for svelte's hydrate()
export const hydrate = async (router, { shell, props, ...options } = {}) => {
  if (!router?.config || router.navigator?.attached) {
    return coreHydrate(router, options);
  }
  if (shell) {
    const { mount } = router.config;
    const target = typeof mount === 'string' ? document.querySelector(mount) : (mount || null);
    if (!target) {
      throw new Error(`Router: mount target '${mount}' not found`);
    }
    const hasDom = Boolean(target.firstChild);
    const sent = Object.keys(options.data ?? {});
    preparePlace(router);
    let served = null;
    const started = coreHydrate(router, { ...options, mount: false });
    // core hydrate() writes mount: false onto router.config when given mount: false; restore original mount
    router.config.mount = mount;
    const { adopt } = router.hydrating ?? {};
    // svelte trusts html it takes over, so only the page the server drew is hydrated;
    // any mismatch (signed-out redirect, refusal, or empty mount) clears server html and mounts fresh
    if (adopt) {
      router.hydrating.adopt = (routes) => {
        adopt(routes);
        const isSame = routes.length === sent.length && routes.every(({ route }) => sent.includes(route.id));
        served = isSame ? router.page : null;
      };
    }
    await started;
    if (!router.navigator.attached) {
      places.set(router, null);
      return router;
    }
    const shellProps = { router, ...(typeof props === 'function' ? props(router) : props) };
    const canAdopt = hasDom && served !== null && router.page === served;
    try {
      if (!canAdopt) {
        target.replaceChildren();
      }
      const app = (canAdopt ? svelteHydrate : svelteMount)(shell, { target, props: shellProps });
      shells.set(router, app);
    }
    catch (error) {
      places.set(router, null);
      router.stop();
      throw error;
    }
    return router;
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
