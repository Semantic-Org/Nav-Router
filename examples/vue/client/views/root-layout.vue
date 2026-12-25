<script setup>
import { href, NavLink } from '@nav-router/vue';

import { signIn, user } from '../store.js';
</script>

<template>
  <div class="shell">
    <header class="top">
      <a :href="href('home')" class="brand">Acme Console</a>
      <slot name="breadcrumbs" />
      <nav class="links" aria-label="Primary">
        <NavLink to="home">Overview</NavLink>
        <NavLink to="team" :args="{ org: 'acme' }">Acme</NavLink>
        <NavLink to="team" :args="{ org: 'globex' }">Globex</NavLink>
        <NavLink to="analytics" :args="{ org: 'acme' }">Analytics</NavLink>
        <NavLink to="settings" :args="{ org: 'acme' }">Settings</NavLink>
        <NavLink to="legacyDocs">Old docs</NavLink>
      </nav>
      <div class="who">
        <span class="badge" :data-role="user?.role ?? 'none'">
          {{ user ? `${user.name} (${user.role})` : 'Signed out' }}
        </span>
        <button type="button" @click="signIn(null)">Out</button>
        <button type="button" @click="signIn('member')">Member</button>
        <button type="button" @click="signIn('admin')">Admin</button>
      </div>
    </header>
    <main class="body">
      <slot />
    </main>
  </div>
</template>
