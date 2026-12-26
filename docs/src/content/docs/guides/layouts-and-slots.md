---
title: Layouts and slots
lede: Share persistent layouts across nested routes and project child views into named slots.
updated: 2026-12-25
---

## Root and nested layouts

Pass a root layout to [`createRouter()`](/api/router/#router) for your outer shell. Add another layout on any section to wrap routes inside that branch:

```js for="core" title="routes.js"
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

```jsx for="react" title="routes.jsx"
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

```jsx for="preact" title="routes.jsx"
import { createRouter, NavLink } from '@nav-router/preact';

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

function TeamLayout({ params, children }) {
  return (
    <div class="team-shell">
      <h2>Team {params.org}</h2>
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

```jsx for="solid" title="routes.jsx"
import { createRouter, NavLink } from '@nav-router/solid';

function AppLayout(props) {
  return (
    <>
      <header>
        <NavLink to="home">Home</NavLink>
        <NavLink to="members" args={{ org: 'acme' }}>Acme</NavLink>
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
        <NavLink to="members" args={{ org: props.params.org }}>Members</NavLink>
        <NavLink to="settings" args={{ org: props.params.org }}>Settings</NavLink>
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

```js for="vue" title="routes.js"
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

```js for="svelte" title="routes.js"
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

Switching between `/teams/acme/members` and `/teams/acme/settings` keeps both shells mounted. Only the active child view swaps, preserving scroll position and local layout state.

:::details[Layout outlets across frameworks]
- **Vanilla JS and Vue** render child views into an unnamed `<slot></slot>` or `<slot />` element.
- **React and Preact** pass the active child view on `children`, so providers in a layout wrap nested pages directly.
- **Solid** exposes `props.children` alongside reactive `props.params` and `props.data` getters.
- **Svelte 5** passes a `children` snippet prop rendered with `{@render children?.()}`.
:::

## Named slots

Add a named outlet to a layout and declare `slots` on any child route. Use named slots for controls like sidebar filters or header actions:

```js for="core" title="routes.js"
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

```jsx for="react" title="routes.jsx"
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

```jsx for="preact" title="routes.jsx"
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

```jsx for="solid" title="routes.jsx"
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

```js for="vue" title="routes.js"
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

```js for="svelte" title="routes.js"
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

- **Child context** — a child route's `slots` view receives that child's `data` and `params`, even when rendered inside an ancestor layout.
- **Defaults and overrides** — a section can set a default view in `slots` that child routes override while active. Leaving the child restores the section default.
- **Clearing to fallback** — set `slots: { sidebar: null }` on a child route to restore the layout's fallback `<slot name="sidebar">` markup or `undefined` prop.

:::details[Targeting an outer layout across nested sections]
In component frameworks, a named slot renders in the nearest layout above the route that fills it. Give an outer route a default view in `slots`, or `null` for none, to anchor that slot to the outer layout, such as root breadcrumbs:

```js for="core" title="routes.js"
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

```jsx for="react" title="routes.jsx"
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

```jsx for="preact" title="routes.jsx"
import { createRouter, NavLink } from '@nav-router/preact';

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

```jsx for="solid" title="routes.jsx"
import { createRouter, NavLink } from '@nav-router/solid';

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
            crumbs: (props) => (
              <>
                <NavLink to="home">Home</NavLink> /{' '}
                <NavLink to="team" args={{ org: props.params.org }}>{props.params.org}</NavLink> / {props.params.id}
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

```js for="vue" title="routes.js"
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

```js for="svelte" title="routes.js"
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

Use a real fallback view on the outer route rather than `null`, which only clears a slot filled higher up.
:::

## Scoping status views to a layout

Set app-wide `statusViews` on your router and override individual keys on any section. Loading, missing, forbidden, and error views then render inside that section's layout:

```js for="core" title="team/routes.js"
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

```jsx for="react" title="team/routes.jsx"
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

```jsx for="preact" title="team/routes.jsx"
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

```jsx for="solid" title="team/routes.jsx"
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

```js for="vue" title="team/routes.js"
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

```js for="svelte" title="team/routes.js"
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

- **Layouts stay mounted** — when `loadMember` returns `notFound()` or a child guard fails, `TeamLayout` stays rendered with `loadTeam` data while the status view mounts inside it.
- **Inherited down the tree** — child routes inherit `statusViews` and override only what they customize. Unmatched URLs render root `statusViews.notFound` inside the root layout; see [Loading states and errors](/guides/loading-states/).
