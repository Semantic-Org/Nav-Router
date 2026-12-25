<script>
  import { href, isActive } from '@nav-router/svelte';

  let { children } = $props();
</script>

<nav class="menu">
  <a href={href('home')} aria-current={isActive('home') ? 'page' : undefined}>Home</a>
  <a href={href('team', { org: 'acme' })} aria-current={isActive('team', { org: 'acme' }) ? 'true' : undefined}>Acme</a>
  <a href={href('team', { org: 'globex' })} aria-current={isActive('team', { org: 'globex' }) ? 'true' : undefined}>Globex</a>
</nav>
<main>{@render children?.()}</main>
