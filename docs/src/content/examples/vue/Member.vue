<script setup>
import { invalidate } from '@nav-router/vue';
import { ref } from 'vue';

import { follow } from './api.js';

// What this route loaded, and what the team's route above it did
const { params, data } = defineProps(['params', 'data']);
const saving = ref(false);

async function save() {
  saving.value = true;
  try {
    await follow(params.id);
    // loads this member again, and leaves the team alone
    await invalidate('member').finished.catch(() => {});
  }
  finally {
    saving.value = false;
  }
}
</script>

<template>
  <article>
    <h1>{{ data.member.name }}</h1>
    <p>{{ data.member.role }} at {{ data.team.name }}</p>
    <button type="button" :disabled="saving" @click="save">Follow · {{ data.member.followers }}</button>
  </article>
</template>
