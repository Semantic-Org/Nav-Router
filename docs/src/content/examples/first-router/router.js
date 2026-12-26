import { createRouter } from 'nav-router';
import { Layout } from './layout.js';

const PEOPLE = { ada: 'Ada Park', mo: 'Mo Reyes' };
const clone = (id) => document.querySelector(id).content.cloneNode(true);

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
      view({ params }) {
        const page = clone('#member-page');
        page.querySelector('h1').textContent = PEOPLE[params.userId] ?? params.userId;
        page.querySelector('[data-user]').textContent = params.userId;
        return page;
      },
    },
  },
});
