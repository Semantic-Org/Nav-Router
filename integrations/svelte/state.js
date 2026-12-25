import { SvelteMap } from 'svelte/reactivity';

// what a router's top view goes in while a RouterView shows it, in an app that has its own mount
// null once the RouterView was taken away
export const places = new WeakMap();

// post-flush cleanup tasks (leaving-view clears and boundary resets) run inside the outermost batch
export const after = [];

// root mount hook registered by hydrate() while adopting server HTML, keeping svelte's hydrate() out of SPA bundles
export const hydrators = new WeakMap();

// mounted shell component owned by hydrate({ shell }), unmounted cleanly when router.stop() runs
export const shells = new WeakMap();

// context key carrying a view's router down into nested components such as NavLink
export const routerKey = Symbol('nav-router/svelte/router');

// bumped when a router starts or stops so NavLink outside RouterView tracks the active router
let tick = 0;
export const routerTick = new SvelteMap([[0, 0]]);
export const bumpRouterTick = () => {
  routerTick.set(0, ++tick);
};

// a place filled before anything shows it: on a server, or by hydrate() for a RouterView
export const preparePlace = (router) => {
  const place = {
    fills: new SvelteMap(),
    leaving: new SvelteMap(),
    owner: router.createSignal(null, { equals: Object.is }),
    isWaiting: true,
  };
  places.set(router, place);
  return place;
};
