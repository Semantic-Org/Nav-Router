<script>
  import RouterPlace from './router-place.svelte';

  let { router } = $props();
</script>

<!-- another router gets a place of its own -->
{#key router}
  <RouterPlace {router} />
{/key}
