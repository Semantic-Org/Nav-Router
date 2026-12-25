<script setup>
import { NavLink, RouterView } from '@nav-router/vue';

import { router } from './router.js';
</script>

<template>
  <nav :class="['menu', { 'is-loading': router.pending }]">
    <NavLink to="home">Home</NavLink>
    <NavLink to="team" :args="{ org: 'acme' }">Acme</NavLink>
    <NavLink to="team" :args="{ org: 'globex' }">Globex</NavLink>
  </nav>
  <main>
    <RouterView :router="router" />
  </main>
</template>
