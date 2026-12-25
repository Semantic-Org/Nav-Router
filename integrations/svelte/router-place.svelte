<script>
  import { untrack } from 'svelte';
  import { SvelteMap } from 'svelte/reactivity';
  import Outlet from './outlet.svelte';
  import { after, places, shells } from './state.js';

  let { router } = $props();

  if (!router) {
    throw new Error(
      'RouterView: pass it your router, as in `<RouterView {router} />`. In a layout, write `{@render children?.()}`',
    );
  }

  const self = {};
  const existing = places.get(router);
  // adopt a place filled by renderPage() or hydrate({ shell }), or reuse the live place of a router moving here
  const waiting = existing?.isWaiting ? existing : null;
  const moving = !waiting && existing && router.navigator.attached ? existing : null;
  let place = $state.raw(
    waiting || moving || {
      fills: new SvelteMap(),
      leaving: new SvelteMap(),
      owner: router.createSignal(null, { equals: Object.is }),
    },
  );
  const shown = $derived.by(() => {
    const owner = place.owner.get();
    if (owner && owner !== self) {
      return null;
    }
    const view = !place.leaving.has('children') && place.fills.get('children');
    return view && !view.failed ? view : null;
  });

  // a view that left outside a batch, as with stop(), or moved to another RouterView is not failed here; its error is still told
  const handleError = (error, reset) => {
    const view = place.owner.peek() === self ? (place.leaving.get('children') ?? place.fills.get('children')) : null;
    view ? view.fail(error) : router.onError(error);
    after.push(reset);
  };

  // starts before any onMount or $effect in the app, so one that navigates finds the router started
  // effects dont run on a server, so nothing starts there
  $effect.pre(() =>
    untrack(() => {
      // a sibling RouterView in the same initial render may have just started the router
      const current = places.get(router);
      if (current && current !== place && router.navigator.attached) {
        place = current;
      }
      // stopped before it was shown, it starts again here
      const isStarted = (waiting || current === place) && router.navigator.attached;
      place.isWaiting = false;
      place.owner.set(self);
      if (!isStarted) {
        if (router.navigator.attached) {
          throw new Error(
            'RouterView: it starts the router itself, so remove the call to start(), or pass your shell to hydrate(app, { data, shell })',
          );
        }
        places.set(router, place);
        router.start();
      }
      const owned = place;
      const ownedRouter = router;
      return () =>
        untrack(() => {
          // a moment later, since another RouterView may be about to show it, as when one shell takes the place of another
          queueMicrotask(() =>
            untrack(() => {
              if (places.get(ownedRouter) === owned && owned.owner.peek() === self) {
                // a hidden RouterView stops the router without unmounting an outer shell owned by hydrate({ shell })
                const shellApp = shells.get(ownedRouter);
                if (shellApp) {
                  shells.delete(ownedRouter);
                }
                try {
                  ownedRouter.stop();
                }
                finally {
                  if (shellApp) {
                    shells.set(ownedRouter, shellApp);
                  }
                  places.set(ownedRouter, null);
                }
              }
            })
          );
        });
    })
  );
</script>

<svelte:boundary onerror={handleError}>
  {#each shown ? [shown] : [] as inner (inner)}
    <Outlet view={inner} />
  {/each}
  {#snippet failed()}{/snippet}
</svelte:boundary>
