// the slot of each router's top view while a RouterView shows it, or null once that was taken away. a router
// that never had one shows its pages at its mount
export const places = new WeakMap();

// what ends the shell that hydrate() was given
export const shells = new WeakMap();

// a slot for the page of a router that starts before its RouterView is there
export const holdPlace = (router) => {
  places.set(router, Object.assign(router.createSignal(null, { equals: Object.is }), { isWaiting: true }));
};
