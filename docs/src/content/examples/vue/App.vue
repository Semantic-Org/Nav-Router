<script setup>
import { href, isActive, isCurrent, RouterView } from '@nav-router/vue';

import { router } from './router.js';
</script>

<template>
  <nav :class="['menu', { 'is-loading': router.pending }]">
    <a :href="href('home')" :class="{ active: isCurrent('home') }">Home</a>
    <a :href="href('team', { org: 'acme' })" :class="{ active: isActive('team', { org: 'acme' }) }">Acme</a>
    <a :href="href('team', { org: 'globex' })" :class="{ active: isActive('team', { org: 'globex' }) }">Globex</a>
  </nav>
  <main>
    <RouterView :router="router" />
  </main>
</template>
