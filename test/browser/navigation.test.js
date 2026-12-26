import { isActive, isCurrent, replace } from 'nav-router';
import { afterEach, describe, expect, it } from 'vitest';
import { commands, userEvent } from 'vitest/browser';

import { closeApp, leftToBrowser, openApp, setAddress, shown } from './helpers/app.js';

const routes = {
  home: { path: '/', view: () => 'Home' },
  member: { path: '/members/:id', view: ({ params }) => `Member ${params.id}` },
  issues: { path: '/issues', view: ({ query }) => `Issues with ${query.q}` },
};

const addToPage = (markup) => {
  const element = document.body.appendChild(document.createElement('div'));
  element.innerHTML = markup;
  return element;
};

const addressOf = (path) => new URL(path, location.origin).href;

afterEach(closeApp);

describe('a link', () => {
  it('opens the page of its route without loading a document', async () => {
    await openApp('/', { routes });
    await userEvent.click(addToPage('<a href="/members/2">Grace</a>').querySelector('a'));
    await expect.poll(shown).toBe('Member 2');
    expect(location.pathname).toBe('/members/2');
    expect(leftToBrowser).toEqual([]);
  });

  it('does so from inside a shadow root', async () => {
    await openApp('/', { routes });
    const shadowRoot = addToPage('').attachShadow({ mode: 'open' });
    shadowRoot.innerHTML = '<a href="/members/2">Grace</a>';
    await userEvent.click(shadowRoot.querySelector('a'));
    await expect.poll(shown).toBe('Member 2');
  });

  it.each([
    ['a Ctrl key held', '<a href="/members/2">Grace</a>', ['Control']],
    ['a Shift key held', '<a href="/members/2">Grace</a>', ['Shift']],
    ['target="_blank"', '<a href="/members/2" target="_blank">Grace</a>', []],
  ])('opens a new tab or window with %s, and leaves the page as it is', async (_, link, modifiers) => {
    await openApp('/', { routes });
    await userEvent.click(addToPage(link).querySelector('a'), { modifiers });
    expect(await commands.closeNewTab()).toBe(addressOf('/members/2'));
    expect(shown()).toBe('Home');
  });

  it.each([
    ['download', '<a href="/members/2" download>Grace</a>', '/members/2'],
    ['rel="external"', '<a href="/members/2" rel="external">Grace</a>', '/members/2'],
    ['a URL on another origin', '<a href="https://example.com/members/2">Grace</a>', 'https://example.com/members/2'],
    ['a path that no route matches', '<a href="/reports">Reports</a>', '/reports'],
  ])('is left to the browser with %s', async (_, link, url) => {
    await openApp('/', { routes });
    await userEvent.click(addToPage(link).querySelector('a'));
    await expect.poll(() => leftToBrowser).toContain(addressOf(url));
    expect(shown()).toBe('Home');
  });
});

describe('a form', () => {
  const form = (method) => `
    <form method="${method}" action="/issues">
      <input name="q" value="login">
      <button>Search</button>
    </form>
  `;

  it('opens its page with the fields as query when the method is get', async () => {
    await openApp('/', { routes });
    await userEvent.click(addToPage(form('get')).querySelector('button'));
    await expect.poll(shown).toBe('Issues with login');
    expect(location.search).toBe('?q=login');
  });

  it('is left to the browser when the method is post', async () => {
    await openApp('/', { routes });
    await userEvent.click(addToPage(form('post')).querySelector('button'));
    await expect.poll(() => leftToBrowser).toEqual([addressOf('/issues')]);
    expect(shown()).toBe('Home');
  });
});

describe('navigate()', () => {
  it('opens a page by route name, by Route and by path', async () => {
    const router = await openApp('/', { routes });
    const settings = router.route({ path: '/settings', view: () => 'Settings' });
    await router.navigate('member', { id: 2 });
    expect(shown()).toBe('Member 2');
    await router.navigate(settings);
    expect(shown()).toBe('Settings');
    await router.navigate('/members/3');
    expect(shown()).toBe('Member 3');
  });

  it('has its page on the screen once it is awaited, however long the data takes', async () => {
    const router = await openApp('/', {
      loadingDelay: 0,
      routes: {
        ...routes,
        report: {
          path: '/report',
          data: () => new Promise((resolve) => setTimeout(resolve, 50, { title: 'Quarterly report' })),
          view: ({ data }) => data.title,
        },
      },
    });
    await router.navigate('report');
    expect(shown()).toBe('Quarterly report');
  });

  it('resolves committed when the URL has changed and finished when the page shows', async () => {
    const report = Promise.withResolvers();
    const router = await openApp('/', {
      loadingDelay: 0,
      routes: { ...routes, report: { path: '/report', data: () => report.promise, view: ({ data }) => data.title } },
    });
    const { committed, finished } = router.navigate('report');
    await committed;
    expect(location.pathname).toBe('/report');
    expect(shown()).toBe('Home');
    report.resolve({ title: 'Quarterly report' });
    await finished;
    expect(shown()).toBe('Quarterly report');
  });

  it('adds a history entry, and replaces the current one when the URL is the same', async () => {
    const router = await openApp('/', { routes });
    const { index } = navigation.currentEntry;
    await router.navigate('member', { id: 2 });
    expect(navigation.currentEntry.index).toBe(index + 1);
    await router.navigate('member', { id: 2 });
    expect(navigation.currentEntry.index).toBe(index + 1);
  });

  describe('overtaken by another click', () => {
    const report = Promise.withResolvers();
    const pages = [];
    const options = {
      loadingDelay: 0,
      onRender: (page) => {
        pages.push(page.route.name);
      },
      routes: { ...routes, report: { path: '/report', data: () => report.promise, view: () => 'Report' } },
    };
    const clickAway = () => userEvent.click(addToPage('<a href="/members/2">Grace</a>').querySelector('a'));

    it('goes on without an error when it is awaited', async () => {
      const router = await openApp('/', options);
      const opening = router.navigate('report');
      await clickAway();
      await opening;
      await expect.poll(shown).toBe('Member 2');
    });

    it('rejects finished with an AbortError', async () => {
      const router = await openApp('/', options);
      const rejected = expect(router.navigate('report').finished).rejects.toMatchObject({ name: 'AbortError' });
      await clickAway();
      await rejected;
    });

    it('never shows its page', async () => {
      const router = await openApp('/', options);
      router.navigate('report');
      await expect.poll(() => location.pathname).toBe('/report');
      await clickAway();
      await expect.poll(shown).toBe('Member 2');
      report.resolve({});
      await router.navigate('home');
      expect(pages).not.toContain('report');
    });
  });
});

describe('replace(), back() and reload()', () => {
  it('replace() leaves no history entry for the page before it', async () => {
    const router = await openApp('/', { routes });
    await router.navigate('member', { id: 1 });
    await replace('member', { id: 2 });
    expect(shown()).toBe('Member 2');
    await router.back();
    expect(shown()).toBe('Home');
  });

  it('back() goes to its fallback when no page of the app comes before', async () => {
    await setAddress('/another-app', { history: 'push' });
    await setAddress('/members/1', { history: 'push' });
    const router = await openApp('/members/1', { routes });
    await router.back('member', { id: 9 });
    expect(shown()).toBe('Member 9');
  });

  it('reload() runs the guards and data() again and keeps scroll and focus', async () => {
    const runs = [];
    const router = await openApp('/members', {
      routes: {
        members: {
          path: '/members',
          permission: () => runs.push('permission') > 0,
          data: () => ({ number: runs.push('data') }),
          view: () => '<div style="height: 3000px">Members</div>',
        },
      },
    });
    const search = addToPage('<input>').firstChild;
    search.focus();
    scrollTo(0, 500);
    await router.reload();
    expect(runs).toEqual(['permission', 'data', 'permission', 'data']);
    expect(scrollY).toBe(500);
    expect(document.activeElement).toBe(search);
  });
});

// a link to one is left to the browser, see above, since the server may have a page there
describe('an unknown URL', () => {
  it('shows the notFound view inside the root layout when it is opened directly', async () => {
    await openApp('/nowhere', {
      layout: () => 'Menu: <slot></slot>',
      statusViews: { notFound: () => 'No such page' },
      routes,
    });
    expect(shown()).toBe('Menu: No such page');
  });
});

describe('isActive() and isCurrent()', () => {
  const team = {
    path: '/teams/:org',
    index: { view: () => 'Overview' },
    routes: { members: { path: '/teams/:org/members', view: () => 'Members' } },
  };

  it('isActive() is true for the open page and the sections above it', async () => {
    await openApp('/teams/acme/members', { routes: { ...routes, team } });
    expect(isActive('members')).toBe(true);
    expect(isActive('team')).toBe(true);
    expect(isActive('home')).toBe(false);
  });

  it('isCurrent() is true for the open page alone, and for a section at its index page', async () => {
    const router = await openApp('/teams/acme/members', { routes: { ...routes, team } });
    expect(isCurrent('members')).toBe(true);
    expect(isCurrent('team')).toBe(false);
    await router.navigate('team', { org: 'acme' });
    expect(isCurrent('team')).toBe(true);
  });

  it('both compare only the args they are given', async () => {
    await openApp('/teams/acme/members?page=2', { routes: { ...routes, team } });
    expect([isActive('team', { org: 'acme' }), isActive('team', { org: 'globex' })]).toEqual([true, false]);
    expect([isCurrent('members', { page: '2' }), isCurrent('members', { page: '3' })]).toEqual([true, false]);
  });
});

describe('title', () => {
  it('sets document.title from the title of the page', async () => {
    const router = await openApp('/', {
      routes: {
        home: { path: '/', title: 'Home', view: () => 'Home' },
        member: { path: '/members/:id', title: ({ params }) => `Member ${params.id}`, view: () => 'Member' },
      },
    });
    expect(document.title).toBe('Home');
    await router.navigate('member', { id: 2 });
    expect(document.title).toBe('Member 2');
  });
});
