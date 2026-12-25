<script>
  import { getRouter } from 'nav-router';
  import { navLinkProps } from 'nav-router/internal/nav-link';
  import { getContext } from 'svelte';

  import { routerKey, routerTick } from './state.js';

  let { to, args, ref = $bindable(), children, ...rest } = $props();

  const scoped = getContext(routerKey);
  const link = $derived(navLinkProps(scoped ?? (routerTick.get(0), getRouter()), to, args, rest));
</script>

<a bind:this={ref} {...link} {...rest}>{@render children?.()}</a>
