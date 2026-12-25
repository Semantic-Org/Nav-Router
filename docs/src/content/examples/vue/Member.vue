<script setup>
import { invalidate } from '@nav-router/vue';
import { ref } from 'vue';

import { follow } from './api.js';

// What this route loaded, and what the team's route above it did
const { params, data } = defineProps(['params', 'data']);

const savingId = ref(null);

async function save() {
  const id = params.id;
  savingId.value = id;
  try {
    await follow(id);
    // loads this member again, and leaves the team alone
    await invalidate('member')?.finished;
  }
  finally {
    if (savingId.value === id) {
      savingId.value = null;
    }
  }
}
</script>

<template>
  <article>
    <h1>{{ data.member.name }}</h1>
    <p>{{ data.member.role }} at {{ data.team.name }}</p>
    <button type="button" :disabled="savingId === params.id" @click="save">
      Follow · {{ data.member.followers }}
    </button>
  </article>
</template>
