import { canAccess, isActive, isCurrent, Router, setRouter } from 'nav-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

class HeadlessRouter extends Router {
  static View = null;
}

describe('href, isActive, isCurrent, and canAccess', () => {
  beforeEach(() => {
    globalThis.location = { href: 'http://localhost/', origin: 'http://localhost' };
  });

  afterEach(() => {
    setRouter(null);
  });

  it('orders href query precedence: args > literal URL query > keepQuery', async () => {
    const app = new HeadlessRouter({
      routes: {
        a: { path: '/a', query: { page: 1 } },
        flags: { path: '/flags', query: { compact: { type: Boolean, default: false } } },
        member: { path: '/members/:id', params: { id: Number } },
        archive: { path: '/archive/:year?/:month?' },
      },
    });
    globalThis.location.href = 'http://localhost/a?keep=1&page=4';
    await app.start();

    const sortQuery = (url) => {
      const [path, search = ''] = url.split('?');
      return search ? `${path}?${search.split('&').sort().join('&')}` : path;
    };

    expect(sortQuery(app.href('/x?a=1&b=2', { a: 3 }))).toBe('/x?a=3&b=2');
    expect(sortQuery(app.href('a', { page: 2 }, { keepQuery: true }))).toBe('/a?keep=1&page=2');
    expect(sortQuery(app.href('/x?keep=9', {}, { keepQuery: true }))).toBe('/x?keep=9&page=4');
    expect(sortQuery(app.href('a', { page: 1 }, { keepQuery: true }))).toBe('/a?keep=1');
    expect(app.href('flags', { compact: true })).toBe('/flags?compact');
    expect(app.href('archive', { year: 2026 })).toBe('/archive/2026');
    expect(app.href('https://example.com/path?x=1')).toBe('https://example.com/path?x=1');
    expect(() => app.href('member', {})).toThrow("Router.href: missing required param 'id' for 'member'");

    app.stop();
  });

  it('agrees between isActive, isCurrent, and href on section, index, child params, and query', async () => {
    const app = new HeadlessRouter({
      routes: {
        team: {
          path: '/team/:org',
          params: { org: 'acme' },
          index: {
            path: '/team/:org/:tab?',
            params: { tab: { allowed: ['overview', 'activity'] } },
          },
          routes: {
            member: { path: '/team/:org/member/:id' },
            settings: { path: '/team/:org/settings' },
          },
        },
      },
    });

    // Index page param matches isActive on section
    globalThis.location.href = 'http://localhost/team/acme/activity';
    await app.start();
    expect(app.href('team', { tab: 'activity' })).toBe('/team/acme/activity');
    expect(isCurrent('team', { tab: 'activity' })).toBe(true);
    expect(isActive('team', { tab: 'activity' })).toBe(true);
    expect(isActive('team', { org: 'acme', tab: 'activity' })).toBe(true);
    expect(isActive('team', { tab: 'overview' })).toBe(false);
    app.stop();

    // Omitted optional param does NOT match same-named query key
    globalThis.location.href = 'http://localhost/team/acme?tab=activity';
    await app.start();
    expect(isActive('team', { org: 'acme' })).toBe(true);
    expect(isActive('team', { tab: 'activity' })).toBe(false);
    expect(isActive('team', { tab: undefined })).toBe(true);
    app.stop();

    // Child route param matches isActive on parent section
    globalThis.location.href = 'http://localhost/team/acme/member/7';
    await app.start();
    expect(isActive('team', { id: '7' })).toBe(true);
    expect(isActive('team', { id: '8' })).toBe(false);
    expect(isCurrent('member', { id: '7' })).toBe(true);
    app.stop();

    // Sibling route without :tab falls back to current.query
    globalThis.location.href = 'http://localhost/team/acme/settings?tab=activity';
    await app.start();
    expect(isActive('team', { org: 'acme', tab: 'activity' })).toBe(true);
    expect(isActive('team', { tab: 'other' })).toBe(false);
    app.stop();
  });

  it('evaluates sync and async permissions in canAccess', async () => {
    const app = new HeadlessRouter({
      user: { role: 'member' },
      routes: {
        pub: { path: '/pub' },
        admin: { path: '/admin', permission: ({ user }) => user?.role === 'admin' },
        asyncOk: { path: '/async-ok', permission: async ({ user }) => Boolean(user) },
      },
    });
    await app.start();

    expect(canAccess('pub')).toBe(true);
    expect(canAccess('admin')).toBe(false);
    expect(await canAccess('asyncOk')).toBe(true);
    expect(canAccess('nonexistent')).toBe(false);
    app.stop();
  });
});
