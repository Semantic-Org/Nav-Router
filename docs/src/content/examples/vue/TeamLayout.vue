<script setup>
import { href, isActive } from '@nav-router/vue';
import { ref } from 'vue';

defineProps(['params', 'data']);

// Stays as it is while you go from member to member, since the layout is never taken away
const showRoles = ref(false);
</script>

<template>
  <div class="team">
    <aside>
      <h2>{{ data.team.name }}</h2>
      <ul>
        <li v-for="{ id, name, role } in data.team.members" :key="id">
          <a
            :href="href('member', { org: params.org, id })"
            :class="{ active: isActive('member', { org: params.org, id }) }"
          >{{ name }}</a>
          <small v-if="showRoles">{{ role }}</small>
        </li>
      </ul>
      <label><input v-model="showRoles" type="checkbox"> Show roles</label>
    </aside>
    <section>
      <slot />
    </section>
  </div>
</template>
