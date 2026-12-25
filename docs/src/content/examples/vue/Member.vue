<script setup>
import { invalidate } from '@nav-router/vue';

import { follow } from './api.js';

// What this route loaded, and what the team's route above it did
const { params, data } = defineProps(['params', 'data']);

async function save() {
  await follow(params.id);
  // loads this member again, and leaves the team alone
  invalidate('member');
}
</script>

<template>
  <article>
    <h1>{{ data.member.name }}</h1>
    <p>{{ data.member.role }} at {{ data.team.name }}</p>
    <button type="button" @click="save">Follow · {{ data.member.followers }}</button>
  </article>
</template>
