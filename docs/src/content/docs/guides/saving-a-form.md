---
title: Saving a form
lede: Submit form writes with `fetch()` and refresh active route data in place.
updated: 2026-12-25
---

## Submitting a form

Send form writes with `fetch()`, then call [`invalidate()`](/api/router/#invalidate) to refresh active loaders. Here each member page renders inside a team section whose layout lists [every member](/guides/loading-data/).

Return `null` when the save succeeds or an object of field messages when it fails:

```js title="api.js"
// null once it's saved, or what to show beside each field
export async function saveMember(id, body) {
  const res = await fetch(`/api/people/${id}`, { method: 'PATCH', body })
    .catch(() => null);
  if (res?.ok) {
    return null;
  }
  if (res?.status === 422) {
    return res.json(); // { name: 'That name is taken' }
  }
  return { form: 'That was not saved. Please try again.' };
}
```

Hold pending state on the form until the request and router refresh finish:

```js for="core" title="member-form.js"
import { invalidate } from 'nav-router';
import { saveMember } from './api.js';

export const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

document.addEventListener('submit', async (event) => {
  const form = event.target.closest('form[data-member]');
  if (!form) return;
  event.preventDefault();
  const button = form.querySelector('button');
  button.disabled = true;
  button.textContent = 'Saving…';
  const errors = await saveMember(form.dataset.member, new FormData(form));
  for (const line of form.querySelectorAll('[data-error]')) {
    line.textContent = errors?.[line.dataset.error] ?? '';
  }
  if (!errors) {
    await invalidate('people').finished.catch(() => {});
  }
  button.disabled = false;
  button.textContent = 'Save';
});

export const memberForm = (member) => `
  <form data-member="${escapeHtml(member.id)}">
    <label>Name <input name="name" value="${escapeHtml(member.name)}"></label>
    <p role="alert" data-error="name"></p>
    <label>Title <input name="title" value="${escapeHtml(member.title)}"></label>
    <p role="alert" data-error="form"></p>
    <button>Save</button>
  </form>
`;
```

```jsx for="react" title="MemberForm.jsx"
import { invalidate } from '@nav-router/react';
import { useState } from 'react';
import { saveMember } from './api.js';

export function MemberForm({ member }) {
  const [errors, setErrors] = useState(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    setSaving(true);
    const errors = await saveMember(member.id, new FormData(event.currentTarget));
    setErrors(errors);
    if (!errors) {
      await invalidate('people').finished.catch(() => {});
    }
    setSaving(false);
  }

  return (
    <form onSubmit={onSubmit}>
      <label>Name <input name="name" defaultValue={member.name} /></label>
      {errors?.name && <p role="alert">{errors.name}</p>}
      <label>Title <input name="title" defaultValue={member.title} /></label>
      {errors?.form && <p role="alert">{errors.form}</p>}
      <button disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
    </form>
  );
}
```

```jsx for="preact" title="MemberForm.jsx"
import { invalidate } from '@nav-router/preact';
import { useState } from 'preact/hooks';
import { saveMember } from './api.js';

export function MemberForm({ member }) {
  const [errors, setErrors] = useState(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    setSaving(true);
    const errors = await saveMember(member.id, new FormData(event.currentTarget));
    setErrors(errors);
    if (!errors) {
      await invalidate('people').finished.catch(() => {});
    }
    setSaving(false);
  }

  return (
    <form onSubmit={onSubmit}>
      <label>Name <input name="name" defaultValue={member.name} /></label>
      {errors?.name && <p role="alert">{errors.name}</p>}
      <label>Title <input name="title" defaultValue={member.title} /></label>
      {errors?.form && <p role="alert">{errors.form}</p>}
      <button disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
    </form>
  );
}
```

```jsx for="solid" title="MemberForm.jsx"
import { invalidate } from '@nav-router/solid';
import { createSignal, Show } from 'solid-js';
import { saveMember } from './api.js';

export function MemberForm(props) {
  const [errors, setErrors] = createSignal(null);
  const [saving, setSaving] = createSignal(false);

  async function onSubmit(event) {
    event.preventDefault();
    setSaving(true);
    const errors = await saveMember(props.member.id, new FormData(event.currentTarget));
    setErrors(errors);
    if (!errors) {
      await invalidate('people').finished.catch(() => {});
    }
    setSaving(false);
  }

  return (
    <form onSubmit={onSubmit}>
      <label>Name <input name="name" defaultValue={props.member.name} /></label>
      <Show when={errors()?.name}><p role="alert">{errors().name}</p></Show>
      <label>Title <input name="title" defaultValue={props.member.title} /></label>
      <Show when={errors()?.form}><p role="alert">{errors().form}</p></Show>
      <button disabled={saving()}>{saving() ? 'Saving…' : 'Save'}</button>
    </form>
  );
}
```

```vue for="vue" title="MemberForm.vue"
<script setup>
import { invalidate } from '@nav-router/vue';
import { reactive, ref } from 'vue';
import { saveMember } from './api.js';

const { member } = defineProps(['member']);
const fields = reactive({ ...member });
const errors = ref(null);
const saving = ref(false);

async function onSubmit(event) {
  saving.value = true;
  errors.value = await saveMember(member.id, new FormData(event.currentTarget));
  if (!errors.value) {
    await invalidate('people').finished.catch(() => {});
  }
  saving.value = false;
}
</script>

<template>
  <form @submit.prevent="onSubmit">
    <label>Name <input v-model="fields.name" name="name"></label>
    <p v-if="errors?.name" role="alert">{{ errors.name }}</p>
    <label>Title <input v-model="fields.title" name="title"></label>
    <p v-if="errors?.form" role="alert">{{ errors.form }}</p>
    <button :disabled="saving">{{ saving ? 'Saving…' : 'Save' }}</button>
  </form>
</template>
```

```svelte for="svelte" title="MemberForm.svelte"
<script>
  import { invalidate } from '@nav-router/svelte';
  import { saveMember } from './api.js';

  let { member } = $props();
  let errors = $state(null);
  let saving = $state(false);

  async function onsubmit(event) {
    event.preventDefault();
    saving = true;
    errors = await saveMember(member.id, new FormData(event.currentTarget));
    if (!errors) {
      await invalidate('people').finished.catch(() => {});
    }
    saving = false;
  }
</script>

<form {onsubmit}>
  <label>Name <input name="name" value={member.name}></label>
  {#if errors?.name}<p role="alert">{errors.name}</p>{/if}
  <label>Title <input name="title" value={member.title}></label>
  {#if errors?.form}<p role="alert">{errors.form}</p>{/if}
  <button disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
</form>
```

- **Validation errors** — rendering field errors in place preserves typed input because no route reloads until the save succeeds.
- **Layout and page refresh** — `invalidate('people')` re-runs the parent section and active child loaders together, updating the sidebar list and heading in one pass.
- **Pending state** — awaiting `.finished` holds `Saving…` until fresh data renders, which also works before closing an edit modal.
- **Superseded refreshes** — `.finished` rejects with an `AbortError` if the user clicks away mid-refresh, so `.catch(() => {})` ignores the cancelled wait.
- **Duplicate submits** — disabling the submit button blocks extra clicks and Enter presses while the request is in flight.

:::note[Form actions in React 19]{for="react"}
React 19 resets uncontrolled inputs after a `<form action>` finishes even when validation fails. Handling submission in `onSubmit` preserves what the user typed.
:::

:::note[Solid 1]{for="solid"}
Use `value` instead of `defaultValue` in Solid 1. In Solid 2, a controlled value binding overwrites typed text whenever sibling state updates.
:::

## Resetting the form between records

Navigating from Ada to Mo reuses the mounted route view in place. Key the form by `data.member.id` so switching records mounts fresh inputs instead of carrying Ada's unsaved text onto Mo:

```js for="core" title="member.js"
import { escapeHtml, memberForm } from './member-form.js';

export const Member = ({ data }) => `
  <h1>${escapeHtml(data.member.name)}</h1>
  ${memberForm(data.member)}
`;
```

```jsx for="react" title="Member.jsx"
import { MemberForm } from './MemberForm.jsx';

export function Member({ data }) {
  return (
    <>
      <h1>{data.member.name}</h1>
      <MemberForm key={data.member.id} member={data.member} />
    </>
  );
}
```

```jsx for="preact" title="Member.jsx"
import { MemberForm } from './MemberForm.jsx';

export function Member({ data }) {
  return (
    <>
      <h1>{data.member.name}</h1>
      <MemberForm key={data.member.id} member={data.member} />
    </>
  );
}
```

```jsx for="solid" title="Member.jsx"
import { Show } from 'solid-js';
import { MemberForm } from './MemberForm.jsx';

export function Member(props) {
  return (
    <>
      <h1>{props.data.member.name}</h1>
      <Show when={props.data.member.id} keyed>
        <MemberForm member={props.data.member} />
      </Show>
    </>
  );
}
```

```vue for="vue" title="Member.vue"
<script setup>
import MemberForm from './MemberForm.vue';

defineProps(['data']);
</script>

<template>
  <h1>{{ data.member.name }}</h1>
  <MemberForm :key="data.member.id" :member="data.member" />
</template>
```

```svelte for="svelte" title="Member.svelte"
<script>
  import MemberForm from './MemberForm.svelte';

  let { data } = $props();
</script>

<h1>{data.member.name}</h1>
{#key data.member.id}
  <MemberForm member={data.member} />
{/key}
```

:::for[core]
String views render fresh HTML on each navigation, resetting inputs without a key.
:::

## Navigating after a save

On a dedicated edit route, invalidate the parent section and navigate once the save succeeds:

```js
if (!errors) {
  invalidate('people');
  if (isCurrent('editMember', { userId: member.id })) {
    await navigate('member', { userId: member.id }).finished.catch(() => {});
  }
}
```

- **Single load** — calling `invalidate('people')` right before `navigate()` refreshes the kept section alongside the destination route.
- **Guarding late saves** — checking [`isCurrent()`](/api/is-active/#iscurrent) avoids pulling the user back if they clicked away while the request was in flight.
- **Create forms** — call [`replace()`](/api/router/#replace) instead of `navigate()` so pressing Back skips the blank form.

## Related

- Standard `<form method="post">` elements [submit through the browser](/guides/navigation/#links-and-get-forms) as a full document request.
- [`confirm-leave`](/plugins/confirm-leave/) prompts before the user leaves a form with unsaved edits.
- [Loading data](/guides/loading-data/#when-data-re-runs) covers which parameter, query, and user changes re-run route loaders.
