import { href, html } from 'nav-router';

// how many times each page's data has run
const loads = {};
const count = (name) => {
  loads[name] = (loads[name] ?? 0) + 1;
  return { loads: loads[name] };
};

const Layout = () => `
  <header>
    <a href="${href('news')}">News</a>
    <a href="${href('reports')}">Reports</a>
  </header>
  <slot></slot>`;

const Page = ({ route, data }) =>
  html`
  <h1>${route.title}</h1>
  <p>Its data has loaded <strong>${data.loads}</strong> time${data.loads === 1 ? '' : 's'}.</p>`;

export const routes = {
  name: 'home',
  layout: Layout,
  index: {
    path: '/',
    view: () => '<h1>Pages</h1><p>Open both pages, then go back.</p>',
  },
  routes: {
    news: {
      path: '/news',
      title: 'News',
      data: () => count('news'),
      view: Page,
    },
    reports: {
      path: '/reports',
      title: 'Reports',
      cache: true,
      data: () => count('reports'),
      view: Page,
    },
  },
};
