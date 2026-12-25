import { Layout } from './layout.js';

const PEOPLE = { ada: 'Ada Park', mo: 'Mo Reyes' };

export const routes = {
  name: 'home',
  layout: Layout,
  index: {
    path: '/',
    view: () => `
      <h1>Team</h1>
      <p>Two people. Each link above is built by
        <code>href()</code> from a route name.</p>`,
  },
  routes: {
    member: {
      path: '/people/:userId',
      view({ params }) {
        const heading = document.createElement('h1');
        heading.textContent = PEOPLE[params.userId] ?? params.userId;
        const line = document.createElement('p');
        const label = document.createElement('code');
        label.textContent = 'params.userId';
        const value = document.createElement('code');
        value.textContent = params.userId;
        line.append(label, ' is ', value, '.');
        return [heading, line];
      },
    },
  },
};
