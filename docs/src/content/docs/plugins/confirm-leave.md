---
title: confirm-leave
kind: plugin
lede: "Prompts before leaving a page with unsaved edits across in-app navigation and tab close."
import: import '@nav-router/plugins/confirm-leave'
size: confirm-leave
updated: 2026-12-25
---

## Usage

Protect unsaved edits from inside a view with [`confirmLeave()`](#confirmleave) or directly on a route with [`canLeave`](#route-options):

```js for="core" label="app.js"
import { confirmLeave } from '@nav-router/plugins/confirm-leave';
import { createRouter } from 'nav-router';

let dirty = false;

export const router = createRouter({
  mount: '#app',
  routes: {
    editPost: {
      path: '/posts/:id/edit',
      view() {
        dirty = false;
        return '<form><textarea name="body"></textarea></form>';
      },
      onCreated({ abortSignal }) {
        document.querySelector('#app').addEventListener(
          'input',
          (event) => {
            if (event.target.closest('form')) dirty = true;
          },
          { signal: abortSignal },
        );
        confirmLeave(
          () => (dirty ? 'Discard unsaved changes?' : true),
          { signal: abortSignal },
        );
      },
    },
  },
});

await router.start();
```

```jsx for="react" label="app.jsx"
import { confirmLeave } from '@nav-router/plugins/confirm-leave';
import { createRouter } from '@nav-router/react';
import { useEffect, useState } from 'react';

function PostEditor() {
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!dirty) return;
    return confirmLeave(() => 'Discard unsaved changes?');
  }, [dirty]);

  return (
    <form onChange={() => setDirty(true)}>
      <textarea name="body" />
    </form>
  );
}

export const router = createRouter({
  mount: '#app',
  routes: {
    editPost: {
      path: '/posts/:id/edit',
      view: ({ params }) => <PostEditor key={params.id} />,
    },
  },
});

await router.start();
```

```jsx for="preact" label="app.jsx"
import { confirmLeave } from '@nav-router/plugins/confirm-leave';
import { createRouter } from '@nav-router/preact';
import { useEffect, useState } from 'preact/hooks';

function PostEditor() {
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!dirty) return;
    return confirmLeave(() => 'Discard unsaved changes?');
  }, [dirty]);

  return (
    <form onInput={() => setDirty(true)}>
      <textarea name="body" />
    </form>
  );
}

export const router = createRouter({
  mount: '#app',
  routes: {
    editPost: {
      path: '/posts/:id/edit',
      view: ({ params }) => <PostEditor key={params.id} />,
    },
  },
});

await router.start();
```

```jsx for="solid" label="app.jsx"
import { confirmLeave } from '@nav-router/plugins/confirm-leave';
import { createRouter } from '@nav-router/solid';
import { createSignal, onCleanup, Show } from 'solid-js';

function PostEditor() {
  const [dirty, setDirty] = createSignal(false);
  const stop = confirmLeave(() => (dirty() ? 'Discard unsaved changes?' : true));
  onCleanup(stop);

  return (
    <form onInput={() => setDirty(true)}>
      <textarea name="body" />
    </form>
  );
}

export const router = createRouter({
  mount: '#app',
  routes: {
    editPost: {
      path: '/posts/:id/edit',
      view: (props) => <Show when={props.params.id} keyed><PostEditor /></Show>,
    },
  },
});

await router.start();
```

```vue for="vue" label="PostEditor.vue"
<script setup>
import { confirmLeave } from '@nav-router/plugins/confirm-leave';
import { onUnmounted, ref } from 'vue';

const dirty = ref(false);
const stop = confirmLeave(() => (dirty.value ? 'Discard unsaved changes?' : true));
onUnmounted(stop);
</script>

<template>
  <form @input="dirty = true">
    <textarea name="body" />
  </form>
</template>
```

```svelte for="svelte" label="PostEditor.svelte"
<script>
  import { confirmLeave } from '@nav-router/plugins/confirm-leave';

  let dirty = $state(false);

  $effect(() => {
    if (!dirty) return;
    return confirmLeave(() => 'Discard unsaved changes?');
  });
</script>

<form oninput={() => (dirty = true)}>
  <textarea name="body"></textarea>
</form>
```

:::for[vue svelte]
Navigating directly between two post editors reuses the mounted component and any text typed inside it. [Key the editor by post ID](/guides/saving-a-form/#resetting-the-form-between-records) in the parent view so each post mounts a fresh form.
:::

Each leave guard receives a context object with the current page, destination, and navigation type, and can return:

- **`true` or `undefined`:** allow leaving without prompting.
- **A non-empty string:** pass the message to [`confirm`](#settings) and cancel if the user declines.
- **`false`:** block navigation silently, or trigger the browser prompt when closing the tab.
- **A `Promise`:** hold link clicks and history traversal until the prompt resolves.

A guard or custom prompt that throws keeps the current page on screen and forwards the error to `onError`.

:::note[Closing or reloading the tab]
Browsers run tab-close checks synchronously and display their own dialog text. Return a message string or `false` synchronously when work is unsaved, and configure [`confirm`](#settings) for async in-app modals.
:::

## Route options

Add `canLeave` to any [route](/api/route-options/) or section:

```params
- name: canLeave
  type: "boolean | string | ((context) => boolean | string | Promise<boolean | string>)"
  description: "Checked when leaving this route, when its parameters or declared `query` keys change, or when leaving the document."
```

Same-page hash jumps and undeclared query updates on the active route do not trigger `canLeave`:

```js for="core" label="routes.js"
import { DraftEditor } from './views.js';

export const draftRoute = {
  name: 'draft',
  path: '/drafts/:id',
  canLeave: ({ destination }) => {
    if (!hasUnsavedDraft() || destination?.route?.name === 'draft-preview') {
      return true;
    }
    return 'Leave without saving this draft?';
  },
  view: DraftEditor,
};
```

```jsx for="react" label="routes.jsx"
import { DraftEditor } from './DraftEditor.jsx';

export const draftRoute = {
  name: 'draft',
  path: '/drafts/:id',
  canLeave: ({ destination }) => {
    if (!hasUnsavedDraft() || destination?.route?.name === 'draft-preview') {
      return true;
    }
    return 'Leave without saving this draft?';
  },
  view: DraftEditor,
};
```

```jsx for="preact" label="routes.jsx"
import { DraftEditor } from './DraftEditor.jsx';

export const draftRoute = {
  name: 'draft',
  path: '/drafts/:id',
  canLeave: ({ destination }) => {
    if (!hasUnsavedDraft() || destination?.route?.name === 'draft-preview') {
      return true;
    }
    return 'Leave without saving this draft?';
  },
  view: DraftEditor,
};
```

```jsx for="solid" label="routes.jsx"
import { DraftEditor } from './DraftEditor.jsx';

export const draftRoute = {
  name: 'draft',
  path: '/drafts/:id',
  canLeave: ({ destination }) => {
    if (!hasUnsavedDraft() || destination?.route?.name === 'draft-preview') {
      return true;
    }
    return 'Leave without saving this draft?';
  },
  view: DraftEditor,
};
```

```js for="vue" label="routes.js"
import DraftEditor from './DraftEditor.vue';

export const draftRoute = {
  name: 'draft',
  path: '/drafts/:id',
  canLeave: ({ destination }) => {
    if (!hasUnsavedDraft() || destination?.route?.name === 'draft-preview') {
      return true;
    }
    return 'Leave without saving this draft?';
  },
  view: DraftEditor,
};
```

```js for="svelte" label="routes.js"
import DraftEditor from './DraftEditor.svelte';

export const draftRoute = {
  name: 'draft',
  path: '/drafts/:id',
  canLeave: ({ destination }) => {
    if (!hasUnsavedDraft() || destination?.route?.name === 'draft-preview') {
      return true;
    }
    return 'Leave without saving this draft?';
  },
  view: DraftEditor,
};
```

## Methods

:::entry
### `confirmLeave()` :kind[method]

```js signature
const dispose = router.confirmLeave(guard, options?)
const dispose = confirmLeave(guard, options?)
```

Registers a leave guard on the active router and returns a cleanup function that removes it. Guards also unregister when `options.signal` aborts or the router stops.

Apps that only declare `canLeave` on routes can import `@nav-router/plugins/confirm-leave` for its side effect alone.

**Parameters**

```params
- name: guard
  type: "(context) => boolean | string | Promise<boolean | string>"
  required: true
  description: Leave check called on link clicks, history traversal, external links, and tab close.
- name: options
  type: object
  default: "{}"
  description: Guard lifecycle options.
  options:
    - name: signal
      type: AbortSignal
      description: Unregisters the guard when aborted.
```
:::

## Settings

Pass `confirm` when creating your router to replace the browser prompt with a custom dialog:

```params
- name: confirm
  type: "(message, context) => boolean | Promise<boolean>"
  default: "window.confirm"
  description: "Prompt handler called when a guard returns a message string. Return `true` or a promise resolving to `true` to proceed."
```

```js title="app.js"
const router = createRouter({
  confirm: (message) => openConfirmDialog({ title: 'Unsaved changes', message }),
  routes,
});
```
