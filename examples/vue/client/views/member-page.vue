<script setup>
import { href, NavLink } from '@nav-router/vue';

import { removeMember, renameMember } from '../store.js';

defineProps(['params', 'query', 'data']);
</script>

<!-- the view's root changes with the query: an article for the profile, a list for the activity -->
<template>
  <ul v-if="query.section === 'activity'" class="page activity">
    <li>{{ data.member.name }} pushed three commits</li>
    <li>Reviewed two pull requests</li>
    <li>
      <a :href="href('member', params)">Back to profile</a>
    </li>
  </ul>
  <article v-else class="page member">
    <h3>{{ data.member.name }}</h3>
    <p class="muted">{{ data.member.role }} · {{ data.member.org }}</p>
    <label>
      Name
      <input :value="data.member.name" @input="renameMember(params.id, $event.target.value)" />
    </label>
    <nav class="sub">
      <NavLink to="member" :args="{ ...params, section: 'profile' }">Profile</NavLink>
      <NavLink to="member" :args="{ ...params, section: 'activity' }">Activity</NavLink>
    </nav>
    <button type="button" class="danger" @click="removeMember(params.id)">Remove {{ data.member.name }}</button>
  </article>
</template>
