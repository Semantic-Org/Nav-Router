<script setup>
defineProps(['data']);
</script>

<template>
  <p>{{ data.team.members.length }} people. Pick one.</p>
</template>
