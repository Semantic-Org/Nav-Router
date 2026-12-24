<script>
  import { untrack } from 'svelte';

  let { view, slots, name, snippet } = $props();

  // a boolean per slot, so swapping views inside a filled slot never re-renders the layout around it
  const shown = $derived(Boolean(view.leaving.has(name) || view.activeFill(name)));

  untrack(() => {
    Object.defineProperty(slots, name, {
      get: () => (shown ? snippet : undefined),
      enumerable: true,
      configurable: true,
    });
  });
</script>
