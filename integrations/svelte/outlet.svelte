<script>
  import Outlet from './outlet.svelte';
  import SlotSnippet from './slot-snippet.svelte';

  let { view } = $props();

  const slots = {};
  const names = $derived([
    'children',
    ...Object.keys(view.route?.slots ?? {}).filter((name) => name !== 'children'),
  ]);
</script>

{#each names as name (name)}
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
  <view.view {...view.props} {...slots} />
  {#snippet failed()}{/snippet}
</svelte:boundary>
