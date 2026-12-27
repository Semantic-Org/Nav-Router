import { createRouter } from 'nav-router';
import { hydrate } from 'nav-router/hydrate';
import { afterEach, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { closeApp, openApp, setAddress, shown } from './helpers/app.js';

const home = { path: '/', view: () => 'Home' };
const members = { path: '/members', view: () => 'Ada, Grace' };
const issues = {
  path: '/issues',
  query: { q: '' },
  slots: { filters: () => 'Open, Closed' },
  view: ({ query }) => `<input id="search" value="${query.q}"> Issues with ${query.q}`,
};
const broken = {
  path: '/broken',
  view: () => {
    throw new Error('the view broke');
  },
};

const menu = () => 'Menu: <slot></slot>';
const sidebar = () => '<aside><slot name="filters">No filters</slot></aside><main><slot></slot></main>';
const mount = () => document.querySelector('#app');

customElements.define(
  'app-shell',
  class extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' }).innerHTML = sidebar();
    }
  },
);

// what the browser shows in a <slot> of the shadow root: the elements given to it, or its own fallback
const slotted = (selector) => {
  const slot = mount().querySelector('app-shell').shadowRoot.querySelector(selector);
  const elements = slot.assignedElements();
  return elements.length ? elements.map((element) => element.textContent).join('') : slot.textContent;
};

afterEach(closeApp);

it('a page shows inside the <slot> of its layout', async () => {
  await openApp('/members', { layout: () => '<nav>Menu</nav><main><slot></slot></main>', routes: { members } });
  expect(mount().querySelector('main slot').textContent).toBe('Ada, Grace');
  expect(shown()).toBe('MenuAda, Grace');
});

it("a named slot shows a route's view, and its own fallback when no route fills it", async () => {
  const router = await openApp('/', { layout: sidebar, routes: { home, issues } });
  const filters = () => mount().querySelector('aside slot').textContent;
  expect(filters()).toBe('No filters');
  await router.navigate('issues');
  expect(filters()).toBe('Open, Closed');
  await router.navigate('home');
  expect(filters()).toBe('No filters');
});

it('a layout that is kept keeps what was typed in it', async () => {
  const router = await openApp('/', {
    layout: () => '<input aria-label="Search"> <slot></slot>',
    routes: { home, members },
  });
  const search = mount().querySelector('input');
  await userEvent.type(page.getByLabelText('Search'), 'ada');
  await router.navigate('members');
  expect(shown()).toBe(' Ada, Grace');
  expect(mount().querySelector('input')).toBe(search);
  expect(search.value).toBe('ada');
});

it('a page shows inside a <slot> in a shadow root', async () => {
  const router = await openApp('/', {
    layout: () => '<app-shell></app-shell>',
    routes: {
      home: { path: '/', view: () => '<p>Home</p>' },
      members: { path: '/members', view: () => '<p>Ada, Grace</p>' },
    },
  });
  expect(slotted('main slot')).toBe('Home');
  await router.navigate('members');
  expect(slotted('main slot')).toBe('Ada, Grace');
});

it('a view that throws calls onError once, the layout stays, and the next page shows', async () => {
  const errors = [];
  const router = await openApp('/', {
    layout: menu,
    onError: (error) => {
      errors.push(error.message);
    },
    routes: { home, members, broken },
  });
  await router.navigate('broken');
  expect(errors).toEqual(['the view broke']);
  expect(shown()).toBe('Menu: ');
  await router.navigate('members');
  expect(shown()).toBe('Menu: Ada, Grace');
  expect(errors).toHaveLength(1);
});

it('with an error view, the error view shows in place of the page that threw', async () => {
  const router = await openApp('/', {
    layout: menu,
    statusViews: { error: () => 'Something broke' },
    onError: () => {},
    routes: { home, broken },
  });
  await router.navigate('broken');
  expect(shown()).toBe('Menu: Something broke');
});

it('on a first visit the loading view shows at the mount, and the page replaces it', async () => {
  const report = Promise.withResolvers();
  const opening = openApp('/report', {
    layout: menu,
    statusViews: { loading: () => 'Loading' },
    routes: { report: { path: '/report', data: () => report.promise, view: ({ data }) => data.title } },
  });
  await expect.poll(() => mount()?.textContent).toBe('Loading');
  report.resolve({ title: 'Quarterly report' });
  await opening;
  expect(shown()).toBe('Menu: Quarterly report');
});

it('a URL that matches no route shows the not-found view at the mount', async () => {
  await openApp('/nowhere', { statusViews: { notFound: () => 'No such page' }, routes: { home } });
  expect(shown()).toBe('No such page');
});

it('stop() removes every view from the mount', async () => {
  const router = await openApp('/issues?q=login', { layout: sidebar, routes: { home, issues } });
  expect(shown()).toBe('Open, Closed Issues with login');
  router.stop();
  expect(mount().innerHTML).toBe('');
});

it('a field with an id keeps the focus and the selection when its view is updated', async () => {
  const router = await openApp('/issues?q=log', { routes: { issues } });
  const search = mount().querySelector('#search');
  search.focus();
  search.setSelectionRange(1, 2);
  await router.navigate('issues', { q: 'login' });
  const updated = mount().querySelector('#search');
  expect(updated).not.toBe(search);
  expect(updated.value).toBe('login');
  expect(document.activeElement).toBe(updated);
  expect([updated.selectionStart, updated.selectionEnd]).toEqual([1, 2]);
});

it("a named slot in a shadow root shows a route's view, and its own fallback when no route fills it", async () => {
  const router = await openApp('/', {
    layout: () => '<app-shell></app-shell>',
    routes: {
      home: { path: '/', view: () => '<p>Home</p>' },
      members: { path: '/members', view: () => '<p>Ada, Grace</p>', slots: { filters: () => '<p>Active</p>' } },
    },
  });
  expect(slotted('aside slot')).toBe('No filters');
  await router.navigate('members');
  expect(slotted('aside slot')).toBe('Active');
  expect(slotted('main slot')).toBe('Ada, Grace');
  await router.navigate('home');
  expect(slotted('aside slot')).toBe('No filters');
});

it('a view in a named slot that throws calls onError once, and the slot shows its fallback', async () => {
  const errors = [];
  const router = await openApp('/', {
    layout: sidebar,
    statusViews: { error: () => 'Something broke' },
    onError: (error) => {
      errors.push(error.message);
    },
    routes: { home, members: { ...members, slots: { filters: broken.view } } },
  });
  await router.navigate('members');
  expect(errors).toEqual(['the view broke']);
  expect(shown()).toBe('No filtersAda, Grace');
});

it('a page that the server rendered is kept as it is, and the next page replaces it', async () => {
  await setAddress('/members');
  // what renderPage() returns for /members
  document.body.innerHTML = '<div id="app">'
    + '<aside><slot name="filters" data-fallback="No filters">Active</slot></aside>'
    + '<main><slot><p>Ada, Grace</p></slot></main>'
    + '</div>';
  const rendered = mount().querySelector('p');
  const router = createRouter({
    mount: '#app',
    layout: sidebar,
    routes: {
      home,
      members: { path: '/members', view: () => '<p>Ada, Grace</p>', slots: { filters: () => 'Active' } },
    },
  });
  await hydrate(router, { data: { '/': {}, members: {} } });
  expect(mount().querySelector('p')).toBe(rendered);
  expect(shown()).toBe('ActiveAda, Grace');
  await router.navigate('home');
  expect(shown()).toBe('No filtersHome');
});
