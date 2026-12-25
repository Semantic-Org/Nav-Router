---
title: Layouts and slots
lede: This guide covers how to share persistent layouts across nested routes and project page content into named slots.
updated: 2026-12-25
---

## Root and nested layouts

Most apps keep primary navigation on screen across every page while subsections add their own local tabs or headers. Pass `layout` to [`createRouter()`](/api/router/#router) for your outer shell, and add another layout on any section to wrap routes inside that branch:

```js for="core" label="Vanilla JS"
// routes.js
import { createRouter } from 'nav-router';
import { AppLayout, HomePage, MemberList, TeamLayout, TeamSettings } from './views.js';

export const router = createRouter({
  mount: '#app',
  layout: AppLayout,
  index: { name: 'home', view: HomePage },
  routes: {
    team: {
      path: '/teams/:org',
      layout: TeamLayout,
      routes: {
        members: { path: '/teams/:org/members', view: MemberList },
        settings: { path: '/teams/:org/settings', view: TeamSettings },
      },
    },
  },
});

await router.start();
```

```jsx for="react" label="React"
// routes.jsx
import { createRouter, NavLink, useView } from '@nav-router/react';

function AppLayout({ children }) {
  return (
    <>
      <header>
        <NavLink to="home">Home</NavLink>
        <NavLink to="members" args={{ org: 'acme' }}>Acme</NavLink>
      </header>
      <main>{children}</main>
    </>
  );
}

function TeamHeading() {
  const { params } = useView('team');
  return <h2>Team {params.org}</h2>;
}

function TeamLayout({ params, children }) {
  return (
    <div className="team-shell">
      <TeamHeading />
      <nav>
        <NavLink to="members" args={{ org: params.org }}>Members</NavLink>
        <NavLink to="settings" args={{ org: params.org }}>Settings</NavLink>
      </nav>
      <section>{children}</section>
    </div>
  );
}

export const router = createRouter({
  mount: '#app',
  layout: AppLayout,
  index: { name: 'home', view: () => <h1>Home</h1> },
  routes: {
    team: {
      path: '/teams/:org',
      layout: TeamLayout,
      routes: {
        members: { path: '/teams/:org/members', view: () => <p>Member list</p> },
        settings: { path: '/teams/:org/settings', view: () => <p>Team settings</p> },
      },
    },
  },
});

await router.start();
```

```jsx for="preact" label="Preact"
// routes.jsx
import { createRouter, href } from '@nav-router/preact';

function AppLayout({ children }) {
  return (
    <>
      <header>
        <a href={href('home')}>Home</a>
        <a href={href('members', { org: 'acme' })}>Acme</a>
      </header>
      <main>{children}</main>
    </>
  );
}

function TeamLayout({ params, children }) {
  return (
    <div class="team-shell">
      <h2>Team {params.org}</h2>
      <nav>
        <a href={href('members', { org: params.org })}>Members</a>
        <a href={href('settings', { org: params.org })}>Settings</a>
      </nav>
      <section>{children}</section>
    </div>
  );
}

export const router = createRouter({
  mount: '#app',
  layout: AppLayout,
  index: { name: 'home', view: () => <h1>Home</h1> },
  routes: {
    team: {
      path: '/teams/:org',
      layout: TeamLayout,
      routes: {
        members: { path: '/teams/:org/members', view: () => <p>Member list</p> },
        settings: { path: '/teams/:org/settings', view: () => <p>Team settings</p> },
      },
    },
  },
});

await router.start();
```

```jsx for="solid" label="Solid"
// routes.jsx
import { createRouter, href } from '@nav-router/solid';

function AppLayout(props) {
  return (
    <>
      <header>
        <a href={href('home')}>Home</a>
        <a href={href('members', { org: 'acme' })}>Acme</a>
      </header>
      <main>{props.children}</main>
    </>
  );
}

function TeamLayout(props) {
  return (
    <div class="team-shell">
      <h2>Team {props.params.org}</h2>
      <nav>
        <a href={href('members', { org: props.params.org })}>Members</a>
        <a href={href('settings', { org: props.params.org })}>Settings</a>
      </nav>
      <section>{props.children}</section>
    </div>
  );
}

export const router = createRouter({
  mount: '#app',
  layout: AppLayout,
  index: { name: 'home', view: () => <h1>Home</h1> },
  routes: {
    team: {
      path: '/teams/:org',
      layout: TeamLayout,
      routes: {
        members: { path: '/teams/:org/members', view: () => <p>Member list</p> },
        settings: { path: '/teams/:org/settings', view: () => <p>Team settings</p> },
      },
    },
  },
});

await router.start();
```

```js for="vue" label="Vue"
// routes.js
import { createRouter } from '@nav-router/vue';
import AppLayout from './AppLayout.vue';
import HomePage from './HomePage.vue';
import MemberList from './MemberList.vue';
import TeamLayout from './TeamLayout.vue';
import TeamSettings from './TeamSettings.vue';

export const router = createRouter({
  mount: '#app',
  layout: AppLayout,
  index: { name: 'home', view: HomePage },
  routes: {
    team: {
      path: '/teams/:org',
      layout: TeamLayout,
      routes: {
        members: { path: '/teams/:org/members', view: MemberList },
        settings: { path: '/teams/:org/settings', view: TeamSettings },
      },
    },
  },
});

await router.start();
```

```js for="svelte" label="Svelte"
// routes.js
import { createRouter } from '@nav-router/svelte';
import AppLayout from './AppLayout.svelte';
import HomePage from './HomePage.svelte';
import MemberList from './MemberList.svelte';
import TeamLayout from './TeamLayout.svelte';
import TeamSettings from './TeamSettings.svelte';

export const router = createRouter({
  mount: '#app',
  layout: AppLayout,
  index: { name: 'home', view: HomePage },
  routes: {
    team: {
      path: '/teams/:org',
      layout: TeamLayout,
      routes: {
        members: { path: '/teams/:org/members', view: MemberList },
        settings: { path: '/teams/:org/settings', view: TeamSettings },
      },
    },
  },
});

await router.start();
```

Moving between `/teams/acme/members` and `/teams/acme/settings` keeps both shells mounted and swaps only the active child page. Scroll position and local component state in parent layouts remain intact.

Each view layer places the active child route inside a layout using its own outlet convention:

- **Vanilla JS and Vue** render child markup into an unnamed `<slot></slot>` or `<slot />` element.
- **React and Preact** pass the rendered child view on `children`, so context providers in a layout wrap nested pages directly.
- **Solid** exposes `props.children` alongside fine-grained reactive `props.params` and `props.data` getters.
- **Svelte 5** passes the child view as the `children` snippet prop for `{@render children?.()}`.

## Named slots

A child route sometimes needs to place controls outside the main content column, such as filters in a sidebar or actions in a header. Add a named slot to the layout and declare `slots` on any route below it:

```js for="core" label="Vanilla JS"
// routes.js
import { createRouter } from 'nav-router';
import { IssueFilters, IssuesPage, ProjectsPage } from './views.js';

const WorkspaceLayout = () => `
  <div class="workspace">
    <aside><slot name="sidebar"><p>All projects</p></slot></aside>
    <main><slot></slot></main>
  </div>
`;

export const router = createRouter({
  mount: '#app',
  routes: {
    projects: {
      path: '/projects',
      layout: WorkspaceLayout,
      index: { view: ProjectsPage },
      routes: {
        issues: {
          path: '/projects/:id/issues',
          slots: { sidebar: IssueFilters },
          view: IssuesPage,
        },
      },
    },
  },
});
```

```jsx for="react" label="React"
// routes.jsx
import { createRouter } from '@nav-router/react';

function WorkspaceLayout({ sidebar, children }) {
  return (
    <div className="workspace">
      <aside>{sidebar ?? <p>All projects</p>}</aside>
      <main>{children}</main>
    </div>
  );
}

export const router = createRouter({
  mount: '#app',
  routes: {
    projects: {
      path: '/projects',
      layout: WorkspaceLayout,
      index: { view: () => <h1>Projects</h1> },
      routes: {
        issues: {
          path: '/projects/:id/issues',
          slots: {
            sidebar: ({ params }) => <nav>Filters for {params.id}</nav>,
          },
          view: () => <h1>Issues</h1>,
        },
      },
    },
  },
});
```

```jsx for="preact" label="Preact"
// routes.jsx
import { createRouter } from '@nav-router/preact';

function WorkspaceLayout({ sidebar, children }) {
  return (
    <div class="workspace">
      <aside>{sidebar ?? <p>All projects</p>}</aside>
      <main>{children}</main>
    </div>
  );
}

export const router = createRouter({
  mount: '#app',
  routes: {
    projects: {
      path: '/projects',
      layout: WorkspaceLayout,
      index: { view: () => <h1>Projects</h1> },
      routes: {
        issues: {
          path: '/projects/:id/issues',
          slots: {
            sidebar: ({ params }) => <nav>Filters for {params.id}</nav>,
          },
          view: () => <h1>Issues</h1>,
        },
      },
    },
  },
});
```

```jsx for="solid" label="Solid"
// routes.jsx
import { createRouter } from '@nav-router/solid';

function WorkspaceLayout(props) {
  return (
    <div class="workspace">
      <aside>{props.sidebar ?? <p>All projects</p>}</aside>
      <main>{props.children}</main>
    </div>
  );
}

export const router = createRouter({
  mount: '#app',
  routes: {
    projects: {
      path: '/projects',
      layout: WorkspaceLayout,
      index: { view: () => <h1>Projects</h1> },
      routes: {
        issues: {
          path: '/projects/:id/issues',
          slots: {
            sidebar: (props) => <nav>Filters for {props.params.id}</nav>,
          },
          view: () => <h1>Issues</h1>,
        },
      },
    },
  },
});
```

```js for="vue" label="Vue"
// routes.js
import { createRouter } from '@nav-router/vue';
import IssueFilters from './IssueFilters.vue';
import IssuesPage from './IssuesPage.vue';
import ProjectsPage from './ProjectsPage.vue';
import WorkspaceLayout from './WorkspaceLayout.vue';

export const router = createRouter({
  mount: '#app',
  routes: {
    projects: {
      path: '/projects',
      layout: WorkspaceLayout,
      index: { view: ProjectsPage },
      routes: {
        issues: {
          path: '/projects/:id/issues',
          slots: { sidebar: IssueFilters },
          view: IssuesPage,
        },
      },
    },
  },
});
```

```js for="svelte" label="Svelte"
// routes.js
import { createRouter } from '@nav-router/svelte';
import IssueFilters from './IssueFilters.svelte';
import IssuesPage from './IssuesPage.svelte';
import ProjectsPage from './ProjectsPage.svelte';
import WorkspaceLayout from './WorkspaceLayout.svelte';

export const router = createRouter({
  mount: '#app',
  routes: {
    projects: {
      path: '/projects',
      layout: WorkspaceLayout,
      index: { view: ProjectsPage },
      routes: {
        issues: {
          path: '/projects/:id/issues',
          slots: { sidebar: IssueFilters },
          view: IssuesPage,
        },
      },
    },
  },
});
```

A named slot renders what the deepest active route assigns to it, and restores the parent's content when you leave that route:

- **Child route context** — a parent layout only sees `data` from its own route and above, whereas a `slots` view declared on a child route receives that child route's `data` and `params`.
- **Section defaults and child overrides** — a section can set a default view in `slots`, and any child route can override that slot while active. Leaving the child restores the section's slot view.
- **Clearing an inherited slot** — set `slots: { sidebar: null }` on a child route to empty a slot filled by an ancestor route.
- **Fallback content** — when no active route fills a slot, `<slot name="sidebar">` in Vanilla JS or Vue shows its inner fallback markup. In React, Preact, Solid, and Svelte, the `sidebar` prop is `undefined` so your component can render fallback UI.

:::for[react preact solid vue svelte]
In component frameworks, a named slot renders in the nearest layout above the route that fills it. Giving an outer route a default view in `slots` anchors that slot to the outer layout instead.

Breadcrumbs are a common case. Declare a default `crumbs` view on the root route so nested pages update the root breadcrumb bar across intermediate section layouts:

```js for="core" label="Vanilla JS"
// routes.js
import { createRouter, href } from 'nav-router';
import { HomePage, MemberCrumbs, MemberPage, RootLayout, TeamLayout, TeamPage } from './views.js';

export const router = createRouter({
  mount: '#app',
  layout: RootLayout,
  slots: { crumbs: () => `<a href="${href('home')}">Home</a>` },
  index: { name: 'home', view: HomePage },
  routes: {
    team: {
      path: '/team/:org',
      layout: TeamLayout,
      index: { view: TeamPage },
      routes: {
        member: {
          path: '/team/:org/members/:id',
          slots: { crumbs: MemberCrumbs },
          view: MemberPage,
        },
      },
    },
  },
});
```

```jsx for="react" label="React"
// routes.jsx
import { createRouter, NavLink } from '@nav-router/react';

const RootLayout = ({ children, crumbs }) => (
  <>
    <nav aria-label="Breadcrumb">{crumbs}</nav>
    <main>{children}</main>
  </>
);

const TeamLayout = ({ children }) => <section className="team">{children}</section>;

export const router = createRouter({
  mount: '#app',
  layout: RootLayout,
  slots: { crumbs: () => <NavLink to="home">Home</NavLink> },
  index: { name: 'home', view: () => <h1>Home</h1> },
  routes: {
    team: {
      path: '/team/:org',
      layout: TeamLayout,
      index: { view: () => <h1>Team</h1> },
      routes: {
        member: {
          path: '/team/:org/members/:id',
          slots: {
            crumbs: ({ params }) => (
              <>
                <NavLink to="home">Home</NavLink> /{' '}
                <NavLink to="team" args={{ org: params.org }}>{params.org}</NavLink> / {params.id}
              </>
            ),
          },
          view: () => <h1>Member</h1>,
        },
      },
    },
  },
});
```

```jsx for="preact" label="Preact"
// routes.jsx
import { createRouter, href } from '@nav-router/preact';

const RootLayout = ({ children, crumbs }) => (
  <>
    <nav aria-label="Breadcrumb">{crumbs}</nav>
    <main>{children}</main>
  </>
);

const TeamLayout = ({ children }) => <section class="team">{children}</section>;

export const router = createRouter({
  mount: '#app',
  layout: RootLayout,
  slots: { crumbs: () => <a href={href('home')}>Home</a> },
  index: { name: 'home', view: () => <h1>Home</h1> },
  routes: {
    team: {
      path: '/team/:org',
      layout: TeamLayout,
      index: { view: () => <h1>Team</h1> },
      routes: {
        member: {
          path: '/team/:org/members/:id',
          slots: {
            crumbs: ({ params }) => (
              <>
                <a href={href('home')}>Home</a> /{' '}
                <a href={href('team', { org: params.org })}>{params.org}</a> / {params.id}
              </>
            ),
          },
          view: () => <h1>Member</h1>,
        },
      },
    },
  },
});
```

```jsx for="solid" label="Solid"
// routes.jsx
import { createRouter, href } from '@nav-router/solid';

const RootLayout = (props) => (
  <>
    <nav aria-label="Breadcrumb">{props.crumbs}</nav>
    <main>{props.children}</main>
  </>
);

const TeamLayout = (props) => <section class="team">{props.children}</section>;

export const router = createRouter({
  mount: '#app',
  layout: RootLayout,
  slots: { crumbs: () => <a href={href('home')}>Home</a> },
  index: { name: 'home', view: () => <h1>Home</h1> },
  routes: {
    team: {
      path: '/team/:org',
      layout: TeamLayout,
      index: { view: () => <h1>Team</h1> },
      routes: {
        member: {
          path: '/team/:org/members/:id',
          slots: {
            crumbs: (props) => (
              <>
                <a href={href('home')}>Home</a> /{' '}
                <a href={href('team', { org: props.params.org })}>{props.params.org}</a> / {props.params.id}
              </>
            ),
          },
          view: () => <h1>Member</h1>,
        },
      },
    },
  },
});
```

```js for="vue" label="Vue"
// routes.js
import { createRouter } from '@nav-router/vue';
import HomeCrumb from './HomeCrumb.vue';
import HomePage from './HomePage.vue';
import MemberCrumbs from './MemberCrumbs.vue';
import MemberPage from './MemberPage.vue';
import RootLayout from './RootLayout.vue';
import TeamLayout from './TeamLayout.vue';
import TeamPage from './TeamPage.vue';

export const router = createRouter({
  mount: '#app',
  layout: RootLayout,
  slots: { crumbs: HomeCrumb },
  index: { name: 'home', view: HomePage },
  routes: {
    team: {
      path: '/team/:org',
      layout: TeamLayout,
      index: { view: TeamPage },
      routes: {
        member: {
          path: '/team/:org/members/:id',
          slots: { crumbs: MemberCrumbs },
          view: MemberPage,
        },
      },
    },
  },
});
```

```js for="svelte" label="Svelte"
// routes.js
import { createRouter } from '@nav-router/svelte';
import HomeCrumb from './HomeCrumb.svelte';
import HomePage from './HomePage.svelte';
import MemberCrumbs from './MemberCrumbs.svelte';
import MemberPage from './MemberPage.svelte';
import RootLayout from './RootLayout.svelte';
import TeamLayout from './TeamLayout.svelte';
import TeamPage from './TeamPage.svelte';

export const router = createRouter({
  mount: '#app',
  layout: RootLayout,
  slots: { crumbs: HomeCrumb },
  index: { name: 'home', view: HomePage },
  routes: {
    team: {
      path: '/team/:org',
      layout: TeamLayout,
      index: { view: TeamPage },
      routes: {
        member: {
          path: '/team/:org/members/:id',
          slots: { crumbs: MemberCrumbs },
          view: MemberPage,
        },
      },
    },
  },
});
```

Without that root default, the member page would hand its breadcrumbs to `TeamLayout` instead of the root shell. Use a real fallback view rather than `null`, which only clears a slot filled higher up.
:::

## Scoping status views to a layout

When a child page is loading, missing, forbidden, or throws an error, keeping surrounding navigation on screen gives people a clear way forward.

Configure app-wide `statusViews` on [`createRouter()`](/api/router/#router), and override individual status views on any section to tailor feedback for that area of your app:

```js for="core" label="Vanilla JS"
// team/routes.js
import { router } from '../router.js';
import { loadMember, loadTeam } from './data.js';
import {
  MemberNotFoundView,
  MemberView,
  TeamErrorView,
  TeamLayout,
  TeamLoadingSkeleton,
  TeamUpgradePrompt,
} from './views.js';

router.section({
  path: '/teams/:org',
  layout: TeamLayout,
  data: loadTeam,
  statusViews: {
    loading: TeamLoadingSkeleton,
    notFound: MemberNotFoundView,
    forbidden: TeamUpgradePrompt,
    error: TeamErrorView,
  },
  routes: {
    member: {
      path: '/teams/:org/members/:id',
      data: loadMember,
      view: MemberView,
    },
  },
});
```

```jsx for="react" label="React"
// team/routes.jsx
import { router } from '../router.jsx';
import { loadMember, loadTeam } from './data.js';
import {
  MemberNotFoundView,
  MemberView,
  TeamErrorView,
  TeamLayout,
  TeamLoadingSkeleton,
  TeamUpgradePrompt,
} from './views.jsx';

router.section({
  path: '/teams/:org',
  layout: TeamLayout,
  data: loadTeam,
  statusViews: {
    loading: TeamLoadingSkeleton,
    notFound: MemberNotFoundView,
    forbidden: TeamUpgradePrompt,
    error: TeamErrorView,
  },
  routes: {
    member: {
      path: '/teams/:org/members/:id',
      data: loadMember,
      view: MemberView,
    },
  },
});
```

```jsx for="preact" label="Preact"
// team/routes.jsx
import { router } from '../router.jsx';
import { loadMember, loadTeam } from './data.js';
import {
  MemberNotFoundView,
  MemberView,
  TeamErrorView,
  TeamLayout,
  TeamLoadingSkeleton,
  TeamUpgradePrompt,
} from './views.jsx';

router.section({
  path: '/teams/:org',
  layout: TeamLayout,
  data: loadTeam,
  statusViews: {
    loading: TeamLoadingSkeleton,
    notFound: MemberNotFoundView,
    forbidden: TeamUpgradePrompt,
    error: TeamErrorView,
  },
  routes: {
    member: {
      path: '/teams/:org/members/:id',
      data: loadMember,
      view: MemberView,
    },
  },
});
```

```jsx for="solid" label="Solid"
// team/routes.jsx
import { router } from '../router.jsx';
import { loadMember, loadTeam } from './data.js';
import {
  MemberNotFoundView,
  MemberView,
  TeamErrorView,
  TeamLayout,
  TeamLoadingSkeleton,
  TeamUpgradePrompt,
} from './views.jsx';

router.section({
  path: '/teams/:org',
  layout: TeamLayout,
  data: loadTeam,
  statusViews: {
    loading: TeamLoadingSkeleton,
    notFound: MemberNotFoundView,
    forbidden: TeamUpgradePrompt,
    error: TeamErrorView,
  },
  routes: {
    member: {
      path: '/teams/:org/members/:id',
      data: loadMember,
      view: MemberView,
    },
  },
});
```

```js for="vue" label="Vue"
// team/routes.js
import { router } from '../router.js';
import { loadMember, loadTeam } from './data.js';
import MemberNotFoundView from './MemberNotFoundView.vue';
import MemberView from './MemberView.vue';
import TeamErrorView from './TeamErrorView.vue';
import TeamLayout from './TeamLayout.vue';
import TeamLoadingSkeleton from './TeamLoadingSkeleton.vue';
import TeamUpgradePrompt from './TeamUpgradePrompt.vue';

router.section({
  path: '/teams/:org',
  layout: TeamLayout,
  data: loadTeam,
  statusViews: {
    loading: TeamLoadingSkeleton,
    notFound: MemberNotFoundView,
    forbidden: TeamUpgradePrompt,
    error: TeamErrorView,
  },
  routes: {
    member: {
      path: '/teams/:org/members/:id',
      data: loadMember,
      view: MemberView,
    },
  },
});
```

```js for="svelte" label="Svelte"
// team/routes.js
import { router } from '../router.js';
import { loadMember, loadTeam } from './data.js';
import MemberNotFoundView from './MemberNotFoundView.svelte';
import MemberView from './MemberView.svelte';
import TeamErrorView from './TeamErrorView.svelte';
import TeamLayout from './TeamLayout.svelte';
import TeamLoadingSkeleton from './TeamLoadingSkeleton.svelte';
import TeamUpgradePrompt from './TeamUpgradePrompt.svelte';

router.section({
  path: '/teams/:org',
  layout: TeamLayout,
  data: loadTeam,
  statusViews: {
    loading: TeamLoadingSkeleton,
    notFound: MemberNotFoundView,
    forbidden: TeamUpgradePrompt,
    error: TeamErrorView,
  },
  routes: {
    member: {
      path: '/teams/:org/members/:id',
      data: loadMember,
      view: MemberView,
    },
  },
});
```

- **Parent layouts stay visible** — if `loadMember` returns `notFound()` or a child route fails a `permission` check, `TeamLayout` and your root layout remain rendered with data from `loadTeam` while the status view mounts inside `TeamLayout`.
- **Unmatched URLs keep the root shell** — visiting a URL that matches no route still renders your root layout with root `statusViews.notFound` inside it.
- **Inherited down the tree** — child routes inherit `statusViews` from their ancestors, so sections only specify the keys they customize. See [Loading states and errors](/guides/loading-states/) for loading timing and error recovery.
