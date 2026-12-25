<script setup>
import { href, isActive, isCurrent } from '@nav-router/vue';

// a link by route name. href() writes its address, and isActive() and isCurrent() are reactive, so
// aria-current follows every navigation. any other attribute falls through to the <a>
defineProps({ route: String, args: Object, under: Boolean });
</script>

<template>
  <a
    :href="href(route, args)"
    :aria-current="isCurrent(route, args) ? 'page' : under && isActive(route, args) ? 'true' : undefined"
  >
    <slot />
  </a>
</template>
