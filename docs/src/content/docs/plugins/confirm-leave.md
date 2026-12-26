---
title: confirm-leave
kind: plugin
lede: "Prompts before leaving a page with unsaved edits across in-app navigation and tab close."
import: import '@nav-router/plugins/confirm-leave'
size: confirm-leave
updated: 2026-12-25
---

## Usage

Guard unsaved edits from inside a view with [`confirmLeave()`](#confirmleave) or on a route with [`canLeave`](#route-options):

```js for="core" title="app.js"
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

```jsx for="react" title="app.jsx"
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

```jsx for="preact" title="app.jsx"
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

```jsx for="solid" title="app.jsx"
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

```vue for="vue" title="PostEditor.vue"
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

```svelte for="svelte" title="PostEditor.svelte"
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
Navigating directly between two post editors reuses the mounted component. [Key the editor by post ID](/guides/saving-a-form/#resetting-the-form-between-records) in the parent view so each record mounts a fresh form.
:::

Each guard receives the current page, destination, and navigation type, and returns:

- **`true` or `undefined`:** allow leaving without prompting.
- **A non-empty string:** pass the message to [`confirm`](#settings) and cancel if declined.
- **`false`:** block navigation silently, or trigger the browser prompt on tab close.
- **A `Promise`:** hold link clicks and history traversal until the prompt resolves. Safari shows the other page's address while Back or Forward waits for the answer.

A guard or prompt that throws keeps the current page on screen and forwards the error to `onError`.

:::note[Closing or reloading the tab]
Browsers run tab-close checks synchronously with their own dialog text. Return a message string or `false` synchronously when work is unsaved, and configure [`confirm`](#settings) for async in-app modals.
:::

## Route options

Add `canLeave` to any [route](/api/route-options/) or section:

```params
- name: canLeave
  type: "boolean | string | ((context) => boolean | string | Promise<boolean | string>)"
  description: "Checked when leaving this route, when its parameters or declared `query` keys change, or when leaving the document."
```

Same-page hash jumps and undeclared query updates skip `canLeave`:

```js for="core" title="routes.js"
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

```jsx for="react" title="routes.jsx"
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

```jsx for="preact" title="routes.jsx"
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

```jsx for="solid" title="routes.jsx"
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

```js for="vue" title="routes.js"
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

```js for="svelte" title="routes.js"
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

Registers a leave guard on the active router and returns a cleanup function. Guards also unregister when `options.signal` aborts or the router stops.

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

Pass `confirm` when creating your router to replace `window.confirm` with a custom dialog. On iPhone, Safari stops showing `window.confirm` after its own Back or Forward until the page reloads. The default then asks in a small dialog in the page, and a `confirm` of your own needs to draw one too:

```params
- name: confirm
  type: "(message, context) => boolean | Promise<boolean>"
  default: "window.confirm"
  description: "Prompt handler called when a guard returns a message string. Return `true` or resolve to `true` to proceed."
```

```js title="app.js"
const router = createRouter({
  confirm: (message) => openConfirmDialog({ title: 'Unsaved changes', message }),
  routes,
});
```
