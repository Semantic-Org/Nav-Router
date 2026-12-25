<script setup>
import { href } from '@nav-router/vue';

import { addMember, removed, restoreMember } from '../store.js';

defineProps(['params', 'data']);
</script>

<template>
  <div class="side-card">
    <h4>
      Members <span class="count">{{ data.members.length }}</span>
    </h4>
    <ul class="list">
      <li v-for="member in data.members" :key="member.id">
        <a :href="href('member', { org: member.org, id: member.id })" class="item">
          <span class="dot" :data-access="member.access"></span>
          {{ member.name }}
        </a>
      </li>
    </ul>
    <div class="side-actions">
      <button type="button" @click="addMember(params.org)">Add member</button>
      <button type="button" :disabled="removed.length === 0" @click="restoreMember">Restore removed</button>
    </div>
    <div class="filler">
      <p v-for="line in 30" :key="line" class="muted">Scroll line {{ line }}</p>
    </div>
  </div>
</template>
