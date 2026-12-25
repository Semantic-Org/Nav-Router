<!-- plain svelte 5 layout: children and named slots arrive as snippet props, and setContext crosses below -->
<script>
  import { NavLink } from '@nav-router/svelte';
  import { setContext } from 'svelte';

  import { signIn, store } from '../store.svelte.js';

  let { children, breadcrumbs } = $props();

  setContext('console', { brand: 'Acme Console', store, signIn });
</script>

<div class="shell">
  <header class="top">
    <a href="/" class="brand">Acme Console</a>
    {@render breadcrumbs?.()}
    <nav class="links" aria-label="Primary">
      <NavLink to="home">Overview</NavLink>
      <NavLink to="team" args={{ org: 'acme' }}>Acme</NavLink>
      <NavLink to="team" args={{ org: 'globex' }}>Globex</NavLink>
      <NavLink to="analytics" args={{ org: 'acme' }}>Analytics</NavLink>
      <NavLink to="settings" args={{ org: 'acme' }}>Settings</NavLink>
      <NavLink to="legacyDocs">Old docs</NavLink>
    </nav>
    <div class="who">
      <span class="badge" data-role={store.user?.role ?? 'none'}>
        {store.user ? `${store.user.name} (${store.user.role})` : 'Signed out'}
      </span>
      <button type="button" onclick={() => signIn(null)}>Out</button>
      <button type="button" onclick={() => signIn('member')}>Member</button>
      <button type="button" onclick={() => signIn('admin')}>Admin</button>
    </div>
  </header>
  <main class="body">
    {@render children?.()}
  </main>
</div>
