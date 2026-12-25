<script setup>
import { NavLink } from '@nav-router/vue';

import { orgs } from '../store.js';

defineProps(['params']);
</script>

<template>
  <div class="team" :data-org="params.org">
    <div class="team-head">
      <h2>
        {{ orgs[params.org]?.name ?? params.org }}
        <small>{{ orgs[params.org]?.region ?? '' }}</small>
      </h2>
      <nav class="tabs" aria-label="Team">
        <NavLink to="roster" :args="{ org: params.org, tab: 'overview' }" class="tab">Overview</NavLink>
        <NavLink to="roster" :args="{ org: params.org, tab: 'members' }" class="tab">Members</NavLink>
        <NavLink to="roster" :args="{ org: params.org, tab: 'activity' }" class="tab">Activity</NavLink>
        <NavLink to="analytics" :args="{ org: params.org }" class="tab">Analytics</NavLink>
        <NavLink to="settings" :args="{ org: params.org }" class="tab">Settings</NavLink>
        <NavLink to="print" :args="{ org: params.org }" class="tab">Print</NavLink>
      </nav>
    </div>
    <div class="team-body">
      <aside id="sidebar-scroll" class="sidebar" tabindex="0">
        <slot name="sidebar">
          <p class="muted fallback">No sidebar on this page.</p>
        </slot>
      </aside>
      <section class="content">
        <slot />
      </section>
    </div>
  </div>
</template>
