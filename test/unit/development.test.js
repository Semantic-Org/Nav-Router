import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as dev from '../../src/development/index.js';

const { href, isActive, preload, router, setRouter } = dev;
const Home = () => '<h1>Home</h1>';

describe('development messages and pre-start helper guards', () => {
  let warnings;
  let spy;

  beforeEach(() => {
    warnings = [];
    spy = vi.spyOn(console, 'warn').mockImplementation((msg) => warnings.push(msg));
    setRouter(null);
  });

  afterEach(() => {
    spy.mockRestore();
    setRouter(null);
  });

  it('reports the raw relative child path typed and suggests the full path', () => {
    expect(() =>
      router({
        routes: {
          team: {
            path: '/team/:org',
            routes: { members: { path: 'members', view: Home } },
          },
        },
      })
    ).toThrow(
      "Route: path 'members' must start with its parent's path '/team/:org' because relative child paths are not supported. Write the full path '/team/:org/members' so any URL can be found with one search",
    );
  });

  it('explains why helpers fail before start() and only suggests app.<method>() for Router methods', () => {
    expect(() => href('home')).toThrow(
      TypeError,
    );
    expect(() => href('home')).toThrow(
      '`href()` was called before a router started. Call `start()` first, or call it on your router, as in `app.href()`',
    );
    expect(() => isActive('home')).toThrow(
      '`isActive()` was called before a router started. Call `start()` first',
    );
    expect(() => isActive('home')).not.toThrow(/app\.isActive/);
  });

  it('names the missing plugin when preload() is called after start() without the plugin', () => {
    const app = router({ index: { name: 'home', view: Home } });
    setRouter(app);
    expect(() => preload('/')).toThrow(
      "`preload()` needs its plugin. Add `import '@nav-router/plugins/preload-intent'`",
    );
  });

  it('prefixes warnings with [nav-router] and catches mistyped names, misplaced options, and shadowed shapes', () => {
    const app = router({
      notFound: Home,
      index: { name: 'home', view: Home },
      routes: {
        bad: { path: '/bad', holdCommit: 0, view: Home },
        a: { path: '/dup-check/:x', view: Home },
        b: { path: '/dup-check/:y', view: Home },
      },
    });
    app.href('typoName', { id: 1 });
    app.resolveView(new Function("return () => import('./nonexistent.js')")());

    const all = warnings.join('\n');
    expect(warnings.every((w) => w.startsWith('[nav-router] '))).toBe(true);
    expect(all).toContain('router: `notFound` belongs inside `statusViews: { notFound: ... }`');
    expect(all).toContain("route 'bad': `holdCommit` is a router setting, not a route option");
    expect(all).toContain(
      "route 'b' ('/dup-check/:y') can never match, because 'a' ('/dup-check/:x') matches the same URLs",
    );
    expect(all).toContain("no route is named 'typoName', so it was treated as a path");
    expect(all).toContain('a view is a bare `() => import(...)`');
  });
});
