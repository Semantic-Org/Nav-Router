import { router } from 'nav-router';
import { describe, expect, it } from 'vitest';

const noop = () => '';

describe('route matching and coercion', () => {
  it('ranks literal > allowed > typed > bare > optional > wildcard', () => {
    const app = router({
      routes: {
        wildcard: { path: '/docs/*', view: noop },
        bare: { path: '/docs/:slug', view: noop },
        numeric: { path: '/docs/:id', params: { id: Number }, view: noop },
        allowed: { path: '/docs/:kind', params: { kind: { allowed: ['guide', 'api'] } }, view: noop },
        literal: { path: '/docs/start', view: noop },
      },
    });

    expect(app.match('http://localhost/docs/start')?.route.name).toBe('literal');
    expect(app.match('http://localhost/docs/guide')?.route.name).toBe('allowed');
    expect(app.match('http://localhost/docs/42')?.route.name).toBe('numeric');
    expect(app.match('http://localhost/docs/42')?.params).toEqual({ id: 42 });
    expect(app.match('http://localhost/docs/intro')?.route.name).toBe('bare');
    expect(app.match('http://localhost/docs/a/b/c')?.route.name).toBe('wildcard');
    expect(app.match('http://localhost/docs/a/b/c')?.params).toEqual({ '*': 'a/b/c' });
  });

  it('handles optional params, defaults, base paths, cross-origin URLs, and malformed escapes', () => {
    const app = router({
      base: '/app',
      routes: {
        archive: {
          path: '/blog/archive/:year?',
          params: { year: Number },
          view: noop,
        },
        team: {
          path: '/team/:org',
          params: { org: 'acme' },
          index: {
            path: '/team/:org/:tab',
            params: { tab: { default: 'overview', allowed: ['overview', 'activity'] } },
            view: noop,
          },
        },
      },
    });

    expect(app.match('http://localhost/app/blog/archive')?.params).toEqual({ year: undefined });
    expect(app.match('http://localhost/app/blog/archive/2026')?.params).toEqual({ year: 2026 });
    expect(app.match('http://localhost/app/team/acme')?.params).toEqual({ org: 'acme', tab: 'overview' });
    expect(app.match('http://localhost/app/team/acme/other')).toBeNull();
    expect(app.match('http://localhost/outside')).toBeNull();
    expect(app.match('https://evil.example/app/blog/archive')).toBeNull();
    expect(app.match('http://localhost/app/blog/archive/%E0%A4%A')).toBeNull();
  });

  it('coerces query values, keeps bare flags, falls back on invalid values, and sanitizes returnTo', () => {
    const app = router({
      routes: {
        list: {
          path: '/list',
          query: {
            page: { type: Number, default: 1 },
            compact: { type: Boolean, default: false },
            sort: { allowed: ['name', 'joined'], default: 'name' },
            since: Date,
          },
          view: noop,
        },
      },
    });

    const matched = app.match(
      'http://localhost/list?page=3&compact&sort=joined&since=2026-12-24&q=hello&returnTo=%2Fsettings',
    );
    expect(matched?.query).toEqual({
      page: 3,
      compact: true,
      sort: 'joined',
      since: new Date('2026-12-24T00:00:00.000Z'),
      q: 'hello',
      returnTo: '/settings',
    });

    const invalid = app.match('http://localhost/list?page=abc&sort=invalid&returnTo=https://evil.example/phish');
    expect(invalid?.query).toEqual({
      page: 1,
      compact: false,
      sort: 'name',
    });
  });

  it('throws when a child route omits its parent path prefix', () => {
    expect(() =>
      router({
        routes: {
          team: {
            path: '/team/:org',
            routes: {
              members: { path: 'members', view: noop },
            },
          },
        },
      })
    ).toThrow(/must start with .*'\/team\/:org'/);
  });
});
