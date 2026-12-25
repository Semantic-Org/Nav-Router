---
title: View
kind: class
lede: Renders and updates route views inside DOM slots or UI framework component trees.
import: import { View, DomView, html } from 'nav-router'
updated: 2026-12-25
---

:::entry
### `View` :kind[class]

```js signature
class CustomView extends View {
  static place = 'anchor';
  create({ view, context, target, anchor, element }) {}
  update(context) {}
  destroy() { super.destroy(); }
}
```

Base adapter for rendering route views and layouts onto the page. Plain JavaScript apps use [DomView](#domview) by default, while framework packages assign their own subclass to `Router.View`.
:::

:::entry
### `View.place` :kind[property]

```js signature
static place = 'anchor' // 'anchor' | 'element'
```

Controls how the adapter prepares the container returned by [findSlot()](#findslot):

- **`'anchor'`** — Default mode. Inserts paired boundary nodes inside `target` and passes the closing node to `create()`, leaving sibling nodes untouched.
- **`'element'`** — Passes `target` directly to `create()` without boundary nodes so a framework root owns the container.
:::

## Properties

| Property | Type | Description |
| --- | --- | --- |
| `router` | `Router` | Owning [`Router`](/api/router/) instance. |
| `route` | `Route` | [`Route`](/api/route/) whose context started this view. |
| `view` | `unknown` | Resolved view function, component, or node from the route configuration. |
| `context` | `object` | Render context most recently passed to this view. |
| `parent` | `View \| null` | Nearest rendered ancestor layout `View`, or `null` at the mount root. |
| `ancestors` | `View[]` | Rendered ancestor layout `View` instances, nearest first. |
| `slot` | `string \| undefined` | Named slot key when filling `route.slots`, or `undefined` for the default slot. |
| `target` | `Node \| unknown` | Container returned by `findSlot()`. |
| `nodes` | `Node[]` | Live DOM nodes currently rendered by this view. |

## Subclass methods

:::entry
### `create()` :kind[method]

```js signature
view.create({ view, context, target, anchor, element })
```

Mounts the resolved view into `target`, inserting before `anchor` in anchor mode.

**Parameters**

```params
- name: view
  type: unknown
  description: Resolved view function, component, or DOM value.
- name: context
  type: object
  description: Render context providing route parameters, query values, loaded `data`, and page state.
- name: target
  type: "Node | unknown"
  description: Container returned by `findSlot()`.
- name: anchor
  type: "Node | undefined"
  description: Closing boundary node to insert before in `'anchor'` mode.
- name: element
  type: "Node | unknown"
  description: Alias for `target`.
```
:::

:::entry
### `update()` :kind[method]

```js signature
view.update(context)
```

Updates a mounted view when route parameters, query values, or loaded data change. Return nothing when updating in place, or return a replacement `View` instance when recreated.
:::

:::entry
### `destroy()` :kind[method]

```js signature
view.destroy()
```

Unmounts the view when its route leaves the page or swaps views. Dispose any framework root first, then call `super.destroy()` to remove rendered nodes and restore slot fallback content.
:::

:::entry
### `findSlot()` :kind[method]

```js signature
view.findSlot()
```

Locates the container this view mounts into, returning the root mount element or searching ancestor layouts and open shadow roots for a matching `<slot>`. Override this method when your framework passes slots as component props.
:::

## Built-in DOM view

:::entry
### `DomView` :kind[class]

```js signature
Router.View // DomView in browsers, null when document is undefined
```

Default browser view adapter. Renders an HTML string, `<template>` element, DOM node, fragment, or function returning markup, and projects nested views into `<slot>` elements across light and shadow DOM.

Passing a `<template>` element clones its content on each render, leaving the template in the document. Updates re-render in place and restore focus and text selection on controls with an `id`.

```js
import { createRouter, href, html } from 'nav-router';

const app = createRouter({
  mount: '#app',
  layout: () => `
    <aside><slot name="sidebar">Default sidebar</slot></aside>
    <main><slot></slot></main>
  `,
  routes: [
    {
      name: 'team',
      path: '/teams/:org',
      slots: {
        sidebar: ({ params }) => html`<nav><a href="${href('team', { org: params.org })}">${params.org}</a></nav>`,
      },
      view: document.querySelector('#team-template'),
    },
  ],
});
```
:::

:::entry
### `html` :kind[function]

```js signature
html`<h1>${value}</h1>`
html.unsafe(markup)
```

Writes a view's markup and escapes every value filled into it. Another `html` template renders as markup, alone or in a list, and `null`, `undefined`, `true`, and `false` render nothing. Leave out `join('')`, which turns a list back into a plain string.

```js title="team-page.js"
import { html } from 'nav-router';

export const TeamPage = ({ data }) => html`
  <h1>${data.team.name}</h1>
  <ul>
    ${data.members.map(({ name, avatar }) => html`<li><img src="${avatar}" alt="">${name}</li>`)}
  </ul>
  ${data.team.isNew && html`<p>New this week</p>`}
`;
```

- **Quote attributes** — write `title="${name}"`, since a value without quotes around it can add attributes of its own.
- **Links from users** — escaping does not stop a `javascript:` URL, so check the scheme of an `href` somebody else wrote.
- **Trusted markup** — `html.unsafe()` renders markup as it is. Clean what users wrote first, as in `html.unsafe(DOMPurify.sanitize(article.body))`.
:::
