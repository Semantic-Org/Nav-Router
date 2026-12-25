<script>
  import { NavLink } from '@nav-router/svelte';

  import { orgs } from '../store.svelte.js';

  let { children, sidebar, params } = $props();
</script>

<div class="team" data-org={params.org}>
  <div class="team-head">
    <h2>
      {orgs[params.org]?.name ?? params.org} <small>{orgs[params.org]?.region ?? ''}</small>
    </h2>
    <nav class="tabs" aria-label="Team">
      <NavLink to="team" args={{ org: params.org, tab: 'overview' }} class="tab">Overview</NavLink>
      <NavLink to="team" args={{ org: params.org, tab: 'members' }} class="tab">Members</NavLink>
      <NavLink to="team" args={{ org: params.org, tab: 'activity' }} class="tab">Activity</NavLink>
      <NavLink to="analytics" args={{ org: params.org }} class="tab">Analytics</NavLink>
      <NavLink to="settings" args={{ org: params.org }} class="tab">Settings</NavLink>
      <NavLink to="print" args={{ org: params.org }} class="tab">Print</NavLink>
    </nav>
  </div>
  <div class="team-body">
    <!-- svelte-ignore a11y_no_noninteractive_tabindex: a scroll container, reached by keyboard -->
    <aside id="sidebar-scroll" class="sidebar" tabindex="0">
      {#if sidebar}
        {@render sidebar()}
      {:else}
        <p class="muted fallback">No sidebar on this page.</p>
      {/if}
    </aside>
    <section class="content">
      {@render children?.()}
    </section>
  </div>
</div>
