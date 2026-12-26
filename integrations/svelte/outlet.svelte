<script>
  import { setContext } from 'svelte';
  import Outlet from './outlet.svelte';
  import SlotSnippet from './slot-snippet.svelte';
  import { routerKey } from './state.js';

  let { view } = $props();

  setContext(routerKey, view.router);

  const slots = {};
  // svelte asks each of the props it spreads whether it has a name before it reads it. on a server it copies them
  view.noteOnServer?.(slots);
  const noted = new Proxy(slots, { has: (slots, name) => name in slots || view.noteSlot(name) });
</script>

{#each view.names as name (name)}
  {#snippet snippet()}
    <svelte:boundary onerror={(error, reset) => view.handleSlotError(name, error, reset)}>
      <!-- keyed one-item #each so swapping views inside a filled slot remounts the view cleanly -->
      {#each view.activeFill(name) ? [view.activeFill(name)] : [] as inner (inner)}
        <Outlet view={inner} />
      {/each}
      {#snippet failed()}{/snippet}
    </svelte:boundary>
  {/snippet}
  <SlotSnippet {view} {slots} {name} {snippet} />
{/each}<svelte:boundary onerror={(error) => view.fail(error)}>
  <!-- view.names is read here so a layout sees a slot that is filled for the first time -->
  <view.view {...view.props} {...view.names && noted} />
  {#snippet failed(error)}{#if !view.failed}{@const _ = view.fail(error)}{/if}{/snippet}
</svelte:boundary>
