import { createRouter } from '@nav-router/preact/signals';

import { getMember, getTeam } from './api.js';
import { AppLayout, TeamLayout } from './Layout.jsx';
import { Home, Loading, Member, NotFound, TeamHome } from './pages.jsx';

export const router = createRouter({
  title: 'Team directory',
  layout: AppLayout,
  statusViews: { loading: Loading, notFound: NotFound },
  index: { name: 'home', view: Home },
  routes: {
    team: {
      path: '/teams/:org',
      layout: TeamLayout,
      title: ({ data }) => data.team.name,
      // shared as data.team with child routes
      async data({ params, notFound }) {
        const team = await getTeam(params.org);
        return team ? { team } : notFound();
      },
      index: { name: 'teamHome', view: TeamHome },
      routes: {
        member: {
          path: '/teams/:org/members/:id',
          title: ({ data }) => data.member.name,
          async data({ params, notFound }) {
            const member = await getMember(params.org, params.id);
            return member ? { member } : notFound();
          },
          view: Member,
        },
      },
    },
  },
});
