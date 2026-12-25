<script setup>
import { orgs } from '../store.js';
import RouteLink from './route-link.vue';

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
        <RouteLink route="team" :args="{ org: params.org, tab: 'overview' }" class="tab">Overview</RouteLink>
        <RouteLink route="team" :args="{ org: params.org, tab: 'members' }" class="tab">Members</RouteLink>
        <RouteLink route="team" :args="{ org: params.org, tab: 'activity' }" class="tab">Activity</RouteLink>
        <RouteLink route="analytics" :args="{ org: params.org }" class="tab">Analytics</RouteLink>
        <RouteLink route="settings" :args="{ org: params.org }" class="tab">Settings</RouteLink>
        <RouteLink route="print" :args="{ org: params.org }" class="tab">Print</RouteLink>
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
