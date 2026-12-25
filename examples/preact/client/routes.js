import { createRouter, lazy } from '@nav-router/preact';
import { wait } from '@semantic-ui/utils';

import { store } from './store.js';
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
  restoreScroll: '#sidebar-scroll',
  meta: { description: 'Acme Console, a Preact app on nav-router' },

  index: {
    name: 'home',
    path: '/',
    title: 'Overview',
    data: () => ({ memberCount: store.members.length }),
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
      // read from the store on every load, so an edit followed by invalidate('team') reaches the views
      data: ({ params }) => ({
        members: store.members.filter((member) => member.org === params.org),
        removedCount: store.removed.length,
      }),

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
          // reads the team's slice, so a removal lands as not-found in place and a restore brings it back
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
          data: ({ params, signal }) => ({
            org: params.org,
            latency: wait(1200, { abortController: signal }).then(() => '14ms'),
            uptime: wait(1800, { abortController: signal }).then(() => '99.98%'),
          }),
          view: lazy(() => import('./views/analytics-page.jsx')),
        },

        settings: {
          path: '/team/:org/settings',
          title: 'Settings',
          // run again when router.user changes, so a sign-out refuses the page in place
          permission: ({ user }) => user?.role === 'admin',
          view: SettingsPage,
        },

        print: {
          path: '/team/:org/print',
          title: 'Print',
          // no sidebar, and its own trail in the root's breadcrumbs slot, across the team layout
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
