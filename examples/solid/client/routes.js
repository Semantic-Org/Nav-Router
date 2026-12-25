import { createRouter, lazy } from '@nav-router/solid';

import { members, user } from './store.js';
import { Breadcrumbs } from './views/breadcrumbs.jsx';
import { ErrorPage } from './views/error-page.jsx';
import { ForbiddenPage } from './views/forbidden-page.jsx';
import { HomePage } from './views/home-page.jsx';
import { LoadingPage } from './views/loading-page.jsx';
import { MemberPage } from './views/member-page.jsx';
import { NotFoundPage } from './views/not-found-page.jsx';
import { PrintCrumbs } from './views/print-crumbs.jsx';
import { PrintPage } from './views/print-page.jsx';
import { RootLayout } from './views/root-layout.jsx';
import { SettingsPage } from './views/settings-page.jsx';
import { SignInPage } from './views/sign-in-page.jsx';
import { TeamLayout } from './views/team-layout.jsx';
import { TeamOverviewPage } from './views/team-overview-page.jsx';
import { TeamSidebar } from './views/team-sidebar.jsx';

// a value that takes a while, as one from a server does
const slow = (value, ms) => new Promise((resolve) => setTimeout(resolve, ms, value));

export const app = createRouter({
  title: 'Acme Console',
  layout: RootLayout,
  slots: { breadcrumbs: Breadcrumbs },
  statusViews: {
    notFound: NotFoundPage,
    forbidden: ForbiddenPage,
    loading: LoadingPage,
    error: ErrorPage,
  },
  signInRoute: 'signIn',
  // who is signed in, for guards, data and views. it is a signal, so signing out checks the page at once
  identity: () => user(),
  restoreScroll: '#sidebar-scroll',
  meta: { description: 'Acme Console, a Solid app on nav-router' },

  index: {
    name: 'home',
    path: '/',
    title: 'Overview',
    data: () => ({ memberCount: members().length }),
    view: HomePage,
  },

  routes: {
    signIn: {
      path: '/sign-in',
      title: 'Sign In',
      view: SignInPage,
    },

    team: {
      path: '/team/:org',
      params: { org: { default: 'acme', allowed: ['acme', 'globex'] } },
      title: ({ params }) => `Team ${params.org}`,
      layout: TeamLayout,
      slots: { sidebar: TeamSidebar },
      // follows the store, so an edit to a member shows wherever this data is read
      data: ({ params }) => ({ members: members().filter((member) => member.org === params.org) }),

      index: {
        path: '/team/:org/:tab',
        params: { tab: { default: 'overview', allowed: ['overview', 'members', 'activity'] } },
        title: ({ params }) => params.tab[0].toUpperCase() + params.tab.slice(1),
        view: TeamOverviewPage,
      },

      routes: {
        member: {
          path: '/team/:org/m/:id',
          query: { section: { default: 'profile', allowed: ['profile', 'activity'] } },
          // removed from the team, a member's page says not found, and it comes back when they are restored
          data: async ({ params, parent, notFound }) => {
            const { members } = await parent();
            const member = members.find((candidate) => candidate.id === params.id);
            return member ? { member } : notFound();
          },
          title: ({ data }) => data.member?.name,
          meta: ({ data }) => ({
            description: `${data.member?.name ?? 'A member'} of ${data.member?.org ?? 'the team'}`,
          }),
          view: MemberPage,
        },

        analytics: {
          path: '/team/:org/analytics',
          title: 'Analytics',
          // slow enough for the loading view. going back and forth within a minute doesn't ask again
          cache: ({ changed, previous }) => !changed && Date.now() - previous.at < 60_000,
          data: ({ params }) => ({
            org: params.org,
            latency: slow('14ms', 1200),
            uptime: slow('99.98%', 1800),
          }),
          view: lazy(() => import('./views/analytics-page.jsx')),
        },

        settings: {
          path: '/team/:org/settings',
          title: 'Settings',
          // somebody who signs out on this page sees the forbidden view in its place
          permission: ({ user }) => user?.role === 'admin',
          view: SettingsPage,
        },

        print: {
          path: '/team/:org/print',
          title: 'Print',
          // no sidebar here, and breadcrumbs of its own
          slots: { sidebar: null, breadcrumbs: PrintCrumbs },
          view: PrintPage,
        },
      },
    },

    legacyDocs: {
      path: '/old-docs',
      redirect: 'home',
    },
  },
});
