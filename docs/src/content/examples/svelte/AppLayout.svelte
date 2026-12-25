<script>
  import { NavLink } from '@nav-router/svelte';

  let { children } = $props();
</script>

<nav class="menu">
  <NavLink to="home">Home</NavLink>
  <NavLink to="team" args={{ org: 'acme' }}>Acme</NavLink>
  <NavLink to="team" args={{ org: 'globex' }}>Globex</NavLink>
</nav>
<main>{@render children?.()}</main>
