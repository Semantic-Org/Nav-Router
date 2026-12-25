<script>
  import { untrack } from 'svelte';
  import { SvelteMap } from 'svelte/reactivity';
  import Outlet from './outlet.svelte';
  import { after, places } from './state.js';

  let { router } = $props();

  if (!router) {
    throw new Error(
      'RouterView: pass it your router, as in `<RouterView {router} />`. In a layout, write `{@render children?.()}`',
    );
  }

  // adopt a place filled by renderPage() or hydrate({ mount: false }), else make a fresh one
  const waiting = places.get(router)?.isWaiting ? places.get(router) : null;
  const place = waiting || { fills: new SvelteMap(), leaving: new SvelteMap() };
  let isReady = $state(waiting?.isServed?.() ?? true);
  $effect(() => {
    isReady = true;
  });
  const shown = $derived.by(() => {
    const view = isReady && !place.leaving.has('children') && place.fills.get('children');
    return view && !view.failed ? view : null;
  });

  // a view that left outside a batch, as with stop(), is in neither, and its error is still told
  const handleError = (error, reset) => {
    const view = place.leaving.get('children') ?? place.fills.get('children');
    view ? view.fail(error) : router.onError(error);
    after.push(reset);
  };

  // starts before any onMount or $effect in the app, so one that navigates finds the router started
  // effects dont run on a server, so nothing starts there
  $effect.pre(() =>
    untrack(() => {
      // stopped before it was shown, it starts again here
      const isStarted = waiting && router.navigator.attached;
      place.isWaiting = false;
      if (!isStarted) {
        if (router.navigator.attached) {
          if (!places.get(router)) {
            throw new Error('RouterView: it starts the router itself, so remove the call to start()');
          }
          // the same router in another RouterView moves here
          router.stop();
        }
        places.set(router, place);
        router.start();
      }
      return () =>
        untrack(() => {
          if (places.get(router) === place) {
            router.stop();
            places.set(router, null);
          }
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
