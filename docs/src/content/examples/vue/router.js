import { createRouter } from '@nav-router/vue';
import { h } from 'vue';

import { getMember, getTeam } from './api.js';
import Home from './Home.vue';
import Member from './Member.vue';
import TeamHome from './TeamHome.vue';
import TeamLayout from './TeamLayout.vue';

export const router = createRouter({
  title: 'Team directory',
  statusViews: {
    loading: () => h('p', { class: 'muted' }, 'Loading…'),
    notFound: () => h('p', 'Page not found.'),
  },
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
