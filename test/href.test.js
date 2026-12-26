import { createRouter, href, setRouter } from 'nav-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

const routes = {
  home: { path: '/' },
  issues: {
    path: '/projects/:org/issues',
    query: {
      status: { default: 'open', allowed: ['open', 'closed'] },
      page: 1,
      archived: false,
      labels: [String],
      since: Date,
    },
  },
  team: {
    path: '/teams/:org',
    index: {},
    routes: { member: { path: '/teams/:org/members/:id' } },
  },
  archive: { path: '/archive/:year?' },
  settings: { path: '/settings/:tab?', params: { tab: { default: 'profile' } } },
};

describe('href()', () => {
  const router = createRouter({ routes });

  it('fills the path from args and writes the other keys as query', () => {
    expect(router.href('issues', { org: 'acme', status: 'closed', page: 2 }))
      .toBe('/projects/acme/issues?status=closed&page=2');
  });

  it('builds the URL of a section from its name', () => {
    expect(router.href('team', { org: 'acme' })).toBe('/teams/acme');
  });

  it('takes the route that route() returned in place of a name', () => {
    const invoice = router.route({ path: '/invoices/:number' });
    expect(router.href(invoice, { number: 42 })).toBe('/invoices/42');
  });

  it('throws when a path param is missing', () => {
    expect(() => router.href('member', { org: 'acme' })).toThrowError();
    expect(() => router.href('member', { org: 'acme', id: 'ada' })).not.toThrowError();
  });

  it('leaves out an optional param that is not given', () => {
    expect(router.href('archive')).toBe('/archive');
    expect(router.href('archive', { year: 2026 })).toBe('/archive/2026');
  });

  it('writes the default of an optional param that is not given', () => {
    expect(router.href('settings')).toBe('/settings/profile');
    expect(router.href('settings', { tab: 'billing' })).toBe('/settings/billing');
  });

  it('encodes values so that match() reads the same ones back', () => {
    const member = { org: 'r&d', id: 'ada/lovelace' };
    const query = { status: 'closed', page: 2, archived: true, labels: ['ui', 'r&d'], since: new Date('2026-11-16') };
    expect(router.match(router.href('member', member)).params).toEqual(member);
    expect(router.match(router.href('issues', { org: 'acme', ...query })).query).toEqual(query);
  });

  it('uses the router given to setRouter() when it is imported on its own', () => {
    setRouter(router);
    expect(href('team', { org: 'acme' })).toBe('/teams/acme');
    setRouter(null);
  });
});

describe('query values in href()', () => {
  const router = createRouter({ routes });

  it('leaves out values equal to their default', () => {
    expect(router.href('issues', { org: 'acme', status: 'open', page: 1, archived: false }))
      .toBe('/projects/acme/issues');
  });

  it('writes a true flag as a bare key', () => {
    expect(router.href('issues', { org: 'acme', archived: true })).toBe('/projects/acme/issues?archived');
  });

  it('repeats the key for each item of an array', () => {
    expect(router.href('issues', { org: 'acme', labels: ['ui', 'bug'] }))
      .toBe('/projects/acme/issues?labels=ui&labels=bug');
  });

  it('leaves out undefined and null', () => {
    expect(router.href('issues', { org: 'acme', page: undefined, search: null })).toBe('/projects/acme/issues');
  });
});

describe('href() options', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('appends hash after the query', () => {
    const router = createRouter({ routes });
    expect(router.href('issues', { org: 'acme', page: 2 }, { hash: 'comments' }))
      .toBe('/projects/acme/issues?page=2#comments');
  });

  it('keeps the current query with keepQuery, unless args replace a value', async () => {
    const router = createRouter({ routes });
    await router.start({ url: '/projects/acme/issues?status=closed&page=2&q=login' });
    const url = router.href('issues', { org: 'acme', page: 3 }, { keepQuery: true });
    expect(router.match(url).query).toMatchObject({ status: 'closed', page: 3, q: 'login' });
    router.stop();
  });

  it('prepends base to the path of a route', () => {
    const router = createRouter({ base: '/app', routes });
    expect(router.href('home')).toBe('/app');
    expect(router.href('team', { org: 'acme' })).toBe('/app/teams/acme');
  });

  it('prepends the origin of the page with absolute', () => {
    vi.stubGlobal('location', new URL('https://acme.example/projects'));
    const router = createRouter({ routes });
    expect(router.href('team', { org: 'acme' }, { absolute: true })).toBe('https://acme.example/teams/acme');
  });
});
