import { createRouter, html } from 'nav-router';
import { Layout } from './layout.js';

const PEOPLE = { ada: 'Ada Park', mo: 'Mo Reyes' };

export const router = createRouter({
  mount: '#app',
  name: 'home',
  layout: Layout,
  index: {
    path: '/',
    view: () => document.querySelector('#home-page'),
  },
  routes: {
    member: {
      path: '/people/:userId',
      view: ({ params }) =>
        html`
          <h1>${PEOPLE[params.userId] ?? params.userId}</h1>
          <p><code>params.userId</code> is <code>${params.userId}</code>.</p>
        `,
    },
  },
});
