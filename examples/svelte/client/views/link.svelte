<!--
  a link by route name: href builds the URL, and isActive / isCurrent react to navigation so
  aria-current stays accurate with nothing extra wired. every other prop passes through to <a>
-->
<script>
  import { href, isActive, isCurrent } from '@nav-router/svelte';

  let { route, args, under = false, children, ...rest } = $props();

  const current = $derived(
    isCurrent(route, args) ? 'page' : under && isActive(route, args) ? 'true' : undefined,
  );
</script>

<a href={href(route, args)} aria-current={current} {...rest}>{@render children()}</a>
