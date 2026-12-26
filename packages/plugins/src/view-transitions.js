import { Router } from 'nav-router';
import { noop } from 'nav-router/internal/utils';

// crosses to the page inside a view transition: settle and render are the one moment it snapshots
// around, so what leaves animates out and what appears animates in. the handler settles on the
// promise waitFor names: 'updateCallbackDone', the default, runs the platform's focus reset and
// scroll as soon as the new dom is in, so the page animates in at its place. 'finished' holds them
// through the animation. its own namespace on the router, router({ viewTransitions: { waitFor } })
Router.defaults.viewTransitions ??= {};
// how long the browser may hold the screen for a page, in milliseconds
const HOLD_LIMIT = 100;

const proto = Router.prototype;
const { applyCascade } = proto;

proto.applyCascade = async function(matched, resolved, event = null) {
  // the first paint has nothing to cross from, and a swipe the browser animated is not animated twice
  if (!globalThis.document?.startViewTransition || !event || event.initial || event.hasUAVisualTransition) {
    return applyCascade.call(this, matched, resolved, event);
  }
  const transition = globalThis.document.startViewTransition(async () => {
    // a skipped transition still runs its callback, which would render a cancelled navigation's page
    if (event.signal.aborted) {
      return;
    }
    // the browser freezes the screen and drops clicks until this callback finishes
    // a page slow to render gives up its animation, so the current page stays usable
    const held = setTimeout(() => transition.skipTransition(), HOLD_LIMIT);
    try {
      await applyCascade.call(this, matched, resolved, event);
    }
    finally {
      clearTimeout(held);
    }
  });
  // a skipped transition rejects its promises, which is no error since the page still renders
  // the promise awaited below still reports it
  for (const promise of [transition.ready, transition.updateCallbackDone, transition.finished]) {
    promise.catch(noop);
  }
  event.signal.addEventListener('abort', () => transition.skipTransition(), { once: true });
  await transition[this.config.viewTransitions.waitFor ?? 'updateCallbackDone'];
};
