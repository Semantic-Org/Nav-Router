import { getRouter } from './router.js';

// changes params or query on the current route in place, i.e. a filter typed into or a tab chosen
// * keys declared as path params change the path, all others the query. undefined removes a key
// * reads pending before current, so updates in the same tick or during a load all apply
// * replaces, keeping the fragment, scroll and focus
// * an update during an uncommitted push stays a push and keeps its state
// * an update during a landing waits for the landing to finish so its scroll and focus are kept
// * one that changes nothing does nothing
export const update = (args = {}, options = {}) => {
  const router = getRouter();
  return router.untrack(() => {
    const { navigator, pending, current } = router;
    const { transition } = navigator;
    const base = pending ?? current;
    if (!base?.route) {
      return navigator.catchNavigation();
    }
    const url = router.href(
      base.route,
      { ...base.params, ...router.wholeQuery(base), ...args },
      { hash: new URL(base.url).hash.slice(1) || undefined, ...options },
    );
    if (new URL(url, base.url).href === base.url && options.state === undefined && options.info === undefined) {
      return transition?.result ?? navigator.catchNavigation();
    }
    const uncommitted = pending && !pending.committed;
    const isPush = uncommitted && transition?.navigationType === 'push';
    // a new page that is still loading has not scrolled yet, so replacing it keeps its scroll and focus reset
    const reset = transition?.reset && !transition.page ? undefined : false;
    const next = {
      state: uncommitted ? transition?.destination?.getState?.() : transition?.next?.state,
      info: transition?.next?.info,
      ...options,
      history: isPush ? 'push' : 'replace',
      resetScroll: reset,
      resetFocus: reset,
    };
    if (!transition?.page) {
      return navigator.navigate(url, next);
    }
    transition.next = next;
    router.pending = { ...pending, ...router.match(url) };
    router.notify();
    if (!transition.result) {
      const done = new Promise((resolve) => {
        transition.after = (error) => {
          const to = router.pending.url;
          const opts = transition.next;
          resolve(
            error
              ? Promise.reject(error)
              // in a list, since a promise would wait for an answer given by itself
              : [
                to === router.current.url && opts.state === undefined && opts.info === undefined
                  ? null
                  : navigator.navigate(to, opts),
              ],
          );
        };
      });
      transition.result = navigator.catchNavigation({
        committed: done.then(([nav]) => nav?.committed),
        finished: done.then(([nav]) => nav?.finished),
      });
      // awaited itself it goes on at once: an onRender that waited for it would hold the landing it waits for
      transition.result.then = (...told) => Promise.resolve().then(...told);
    }
    return transition.result;
  });
};
