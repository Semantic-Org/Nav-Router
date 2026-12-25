---
title: Saving a form
lede: This guide covers sending a form, showing what the server refused beside its field, and refreshing the page and the list around it.
updated: 2026-12-25
---

## Sending the form

Your own code sends the change with `fetch()`. The router's part comes after it: [`invalidate()`](/api/router/#invalidate) loads what was changed again, wherever it's on the page.

The examples below edit one person at `/people/:userId`. That page is a child of a `people` section, whose layout shows [the list of everybody](/guides/loading-data/).

Put the request in a function of its own. It gives back `null` once the change is saved, and otherwise what to show beside each field:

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

The form keeps two things, what was refused and whether it's still saving:

```js for="core" label="Vanilla JS"
// member-form.js
import { invalidate } from 'nav-router';
import { saveMember } from './api.js';

export function memberForm(member) {
  const form = document.createElement('form');
  form.innerHTML = `
    <label>Name <input name="name"></label>
    <p role="alert" data-error="name"></p>
    <label>Title <input name="title"></label>
    <p role="alert" data-error="form"></p>
    <button>Save</button>
  `;
  form.elements.name.value = member.name;
  form.elements.title.value = member.title;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('button');
    button.disabled = true;
    button.textContent = 'Saving…';
    const errors = await saveMember(member.id, new FormData(form));
    for (const line of form.querySelectorAll('[data-error]')) {
      line.textContent = errors?.[line.dataset.error] ?? '';
    }
    if (!errors) {
      await invalidate('people').finished.catch(() => {});
    }
    button.disabled = false;
    button.textContent = 'Save';
  });
  return form;
}
```

```jsx for="react" label="React"
// MemberForm.jsx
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

```jsx for="preact" label="Preact"
// MemberForm.jsx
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

```jsx for="solid" label="Solid"
// MemberForm.jsx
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

```vue for="vue" label="Vue"
<!-- MemberForm.vue -->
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

```svelte for="svelte" label="Svelte"
<!-- MemberForm.svelte -->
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

- **Refused:** the words the server sent stand beside their field. Everything typed stays, since nothing loads again until the change is saved.
- **Saved:** `invalidate('people')` loads the section and the page inside it again. The list and the heading change together.
- **Still saving:** `finished` waits until the fresh page is on the screen. Without it the button says Save again while the old name is still above it. Wait the same way before you close a dialog.
- **Gone by then:** `finished` rejects when somebody opens another page before the fresh one is there. The change is saved all the same, so the empty `catch()` has nothing to do.
- **Pressed twice:** a disabled button sends nothing, and neither does Enter in one of the fields.

:::note[Form actions in React 19]{for="react"}
React clears a form after each `action`, also when the server refused it, and what somebody typed is gone. `onSubmit` leaves the fields alone.
:::

:::note[Solid 1]{for="solid"}
Write `value` in place of `defaultValue`. In Solid 2 a `value` that's never set from the input is written back over what was typed.
:::

## One form for each person

Going from Ada to Mo keeps the page's component and hands it Mo's data. A form inside it stays too, with whatever was typed for Ada, and Save would write that to Mo. Tie the form to the person it's for:

```js for="core" label="Vanilla JS"
// member.js
import { memberForm } from './member-form.js';

export function Member({ data }) {
  const heading = document.createElement('h1');
  heading.textContent = data.member.name;
  return [heading, memberForm(data.member)];
}
```

```jsx for="react" label="React"
// Member.jsx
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

```jsx for="preact" label="Preact"
// Member.jsx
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

```jsx for="solid" label="Solid"
// Member.jsx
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

```vue for="vue" label="Vue"
<!-- Member.vue -->
<script setup>
import MemberForm from './MemberForm.vue';

defineProps(['data']);
</script>

<template>
  <h1>{{ data.member.name }}</h1>
  <MemberForm :key="data.member.id" :member="data.member" />
</template>
```

```svelte for="svelte" label="Svelte"
<!-- Member.svelte -->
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
A Vanilla JS view builds its elements again for every page, so each person has a form of their own already.
:::

## Going on after saving

When editing has a page of its own, open the person's page once the change is saved:

```js
if (!errors) {
  invalidate('people');
  if (isCurrent('editMember', { userId: member.id })) {
    await navigate('member', { userId: member.id }).finished.catch(() => {});
  }
}
```

- **Both calls together load once.** The list was on the page before and stays there, so it needs `invalidate()`. It loads along with the page you open.
- **Ask [`isCurrent()`](/api/is-active/#iscurrent) first.** Somebody may have gone elsewhere while it was saving, and would be taken away from there.
- **After adding somebody new,** call [`replace()`](/api/router/#replace) in place of `navigate()`, and Back doesn't lead to the empty form.

## Related

- A form with `method="post"` is [left to the browser](/guides/navigation/#links-and-get-forms), which loads a new document.
- [`confirm-leave`](/plugins/confirm-leave/) asks before somebody leaves with unsaved edits.
- [Loading data](/guides/loading-data/#refreshing-data-after-a-mutation) says when a route loads again without being told.
