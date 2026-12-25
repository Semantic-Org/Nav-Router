<script>
  import { href, isActive } from '@nav-router/svelte';

  let { children } = $props();
</script>

<nav class="menu">
  <a href={href('home')} aria-current={isActive('home') ? 'page' : undefined}>Home</a>
  <a href={href('team', { org: 'acme' })} aria-current={isActive('team', { org: 'acme' }, { exact: false }) ? 'true' : undefined}>Acme</a>
  <a href={href('team', { org: 'globex' })} aria-current={isActive('team', { org: 'globex' }, { exact: false }) ? 'true' : undefined}>Globex</a>
</nav>
<main>{@render children?.()}</main>
