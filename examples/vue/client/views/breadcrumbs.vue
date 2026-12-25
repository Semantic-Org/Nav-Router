<script setup>
// the page is live, so a slot the root declares follows every navigation
defineProps(['page']);
</script>

<template>
  <nav class="crumbs" aria-label="Breadcrumb">{{ (page.titles ?? []).toReversed().join(' / ') }}</nav>
</template>
