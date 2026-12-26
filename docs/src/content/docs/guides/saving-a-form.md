---
title: Saving a form
lede: This guide covers how to save a form with `fetch()` and load the page's data again once it is saved.
updated: 2026-12-26
---

A route has no form action to declare. A save is the app's own `fetch()` in the form's submit handler. The router's part comes after it: `await` [`invalidate()`](/api/router/#invalidate) loads the page's data again.

A `<form method="post">` with no handler [goes to the server](/guides/navigation/#links-and-get-forms) as a full page load.

## Submitting a form

This form edits one member. The route `people` lists everyone in its layout, with the member's page inside it:

```js for="core" title="member-form.js"
import { html, invalidate } from 'nav-router';
import { saveMember } from './api.js';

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
    await invalidate('people');
  }
  button.disabled = false;
  button.textContent = 'Save';
});

export const memberForm = (member) => html`
  <form data-member="${member.id}">
    <label>Name <input name="name" value="${member.name}"></label>
    <p role="alert" data-error="name"></p>
    <label>Title <input name="title" value="${member.title}"></label>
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
      await invalidate('people');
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
      await invalidate('people');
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
      await invalidate('people');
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
    await invalidate('people');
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
      await invalidate('people');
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

`invalidate('people')` runs `data()` again for that route and for the member's page inside it. The page stays up while they load, and the `await` goes on once the list and the heading show the new name.

The `await` never throws. It also goes on when the user has left for another page, or when the load failed and the error view is up.

`saveMember()` is the app's own code. This one answers `null` once the member is saved, or the message to show beside each field:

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

When it answers a message, nothing loads again, so each field keeps what was typed.

:::note[Form actions in React 19]{for="react"}
React 19 resets the fields when a `<form action>` ends, also after a refused save. A submit handler keeps what was typed.
:::

:::note[Solid 1]{for="solid"}
Use `value` instead of `defaultValue` in Solid 1. In Solid 2, a controlled value binding overwrites typed text whenever sibling state updates.
:::

## Closing a dialog

Where the form is in a `<dialog>`, close it after the `await`. The list behind it is already new:

```js
await invalidate('people');
dialog.close();
```

## Resetting the form between records

:::for[react preact solid vue svelte]
Going from Ada to Mo keeps the member's view mounted, and the form inside it keeps its state. A message shown for Ada stays up for Mo. Key the form by the member's id, so each member gets a fresh one:
:::

```js for="core" title="member.js"
import { html } from 'nav-router';
import { memberForm } from './member-form.js';

export const Member = ({ data }) => html`
  <h1>${data.member.name}</h1>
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
A string view is rendered anew for each page, so its form needs no key.
:::

## Navigating after a save

Where the form has a page of its own, go to the member's page once it is saved. These lines take the place of the `await`, where `userId` is the id that was saved:

```js
invalidate('people');
if (isCurrent('editMember', { userId })) {
  await navigate('member', { userId });
}
```

`invalidate()` isn't awaited here, since `navigate()` loads the list again together with the member's page. [`isCurrent()`](/api/is-active/#iscurrent) leaves the user where they are if they went elsewhere while it saved.

:::for[solid svelte]
Read `userId` from the props before the save. Props are live, and after an `await` they can be another member's.
:::

A form that creates a record calls [`replace()`](/api/router/#replace) instead, so Back skips the empty form.

## Related

- [`confirm-leave`](/plugins/confirm-leave/) asks before the user leaves a form with unsaved edits.
- [Loading data](/guides/loading-data/#when-data-re-runs) lists what else runs `data()` again.
