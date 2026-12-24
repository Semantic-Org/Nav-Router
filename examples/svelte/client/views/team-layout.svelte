<script>
  import { href, isCurrent } from '@nav-router/svelte';

  import { orgs } from '../store.svelte.js';

  let { children, sidebar, params } = $props();
</script>

{#snippet tab(label, route, args)}
  <a
    href={href(route, { org: params.org, ...args })}
    class="tab"
    aria-current={isCurrent(route, { org: params.org, ...args }) ? 'page' : undefined}
  >{label}</a>
{/snippet}

<div class="team" data-org={params.org}>
  <div class="team-head">
    <h2>
      {orgs[params.org]?.name ?? params.org} <small>{orgs[params.org]?.region ?? ''}</small>
    </h2>
    <nav class="tabs" aria-label="Team">
      {@render tab('Overview', 'team', { tab: 'overview' })}
      {@render tab('Members', 'team', { tab: 'members' })}
      {@render tab('Activity', 'team', { tab: 'activity' })}
      {@render tab('Analytics', 'analytics')}
      {@render tab('Settings', 'settings')}
      {@render tab('Print', 'print')}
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
