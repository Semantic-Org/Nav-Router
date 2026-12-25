---
title: Web components
lede: Use custom elements as route views and layouts with light DOM or open Shadow DOM slots.
updated: 2026-12-25
---

## Custom elements as views

Custom elements work in views, layouts, named slots, and status views without an adapter. Return custom element tags from your routes and read route data from [getRouter()](/api/router/#getrouter) inside `connectedCallback()`:

```js title="member-editor.js"
import { getRouter, navigate } from 'nav-router';

class MemberEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).innerHTML = `
      <form>
        <h1></h1>
        <button type="submit">Back to team</button>
      </form>
    `;
  }

  connectedCallback() {
    const { member } = getRouter().page.data;
    this.shadowRoot.querySelector('h1').textContent = member.name;
    this.shadowRoot.querySelector('form').onsubmit = (event) => {
      event.preventDefault();
      navigate('team', { org: member.org });
    };
  }
}

customElements.define('member-editor', MemberEditor);
```

```js title="routes.js"
import { createRouter } from 'nav-router';
import './team-overview.js';
import './member-editor.js';

export const router = createRouter({
  mount: '#app',
  routes: {
    team: {
      path: '/teams/:org',
      view: () => '<team-overview></team-overview>',
    },
    member: {
      path: '/teams/:org/members/:id',
      async data({ params, signal }) {
        const res = await fetch(`/api/teams/${params.org}/members/${params.id}`, { signal });
        return { member: await res.json() };
      },
      view: () => '<member-editor></member-editor>',
    },
  },
});

await router.start();
```

The browser connects your element when the route mounts and disconnects it when leaving or updating in place.

## Layouts with open Shadow DOM

A layout custom element can declare `<slot>` outlets inside an open shadow root:

```js title="team-shell.js"
class TeamShell extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).innerHTML = `
      <style>
        :host { display: grid; grid-template-columns: 16rem 1fr; gap: 1.5rem; }
      </style>
      <aside>
        <slot name="sidebar"><p>Team directory</p></slot>
      </aside>
      <main><slot></slot></main>
    `;
  }
}

customElements.define('team-shell', TeamShell);
```

```js title="routes.js"
import './team-shell.js';

router.section({
  path: '/teams/:org',
  layout: () => '<team-shell></team-shell>',
  routes: {
    members: {
      path: '/teams/:org/members',
      view: () => '<member-list></member-list>',
      slots: {
        sidebar: () => '<member-filters></member-filters>',
      },
    },
  },
});
```

When a layout exposes an open shadow root with a matching `<slot>`, the router appends child views as light DOM children with matching slot names. Links inside a shadow root are intercepted directly through `window.navigation`.

## Light DOM and closed shadow roots

- **Light DOM elements:** custom elements without a shadow root work like HTML layouts, swapping child views directly into `<slot>` elements inside the host.
- **Closed Shadow DOM:** layouts cannot project child routes into a closed shadow root because `element.shadowRoot` is `null`. Leaf views without child routes can still use closed shadow roots.

:::note[Register layout elements before mounting]
Define layout custom elements before the route renders, or inside a [lazy()](/api/lazy/) layout module, so their shadow root slots exist on connection.
:::
