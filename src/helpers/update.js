import { each } from '../internal-helpers/utils.js';

import { getRouter } from './router.js';

// changes params or query on the current route in place, i.e. a filter typed into or a tab chosen
// * keys declared as path params change the path, all others the query. undefined removes a key
// * reads pending before current, so updates in the same tick or during a load all apply
// * replaces, keeping the fragment, scroll and focus
// * an update during an uncommitted push stays a push and keeps its state
export const update = (args = {}, options = {}) => {
  const instance = getRouter();
  const [pending, current] = instance.untrack(() => [instance.pending, instance.current]);
  const base = pending ?? current;
  if (!base?.route) {
    return instance.navigator.catchNavigation();
  }
  const merged = { ...base.params, ...instance.wholeQuery(base), ...args };
  each(merged, (value, key) => {
    if (value === undefined) {
      delete merged[key];
    }
  });
  const transition = pending && !pending.committed ? instance.navigator.transition : null;
  const isPush = transition?.navigationType === 'push';
  return instance.navigate(base.route, merged, {
    hash: new URL(base.url).hash.slice(1) || undefined,
    state: transition?.destination?.getState?.(),
    ...options,
    history: isPush ? 'push' : 'replace',
    // the push it joins decides for itself, as a new page or as the next one of a list
    resetScroll: isPush ? undefined : false,
    resetFocus: isPush ? undefined : false,
  });
};
