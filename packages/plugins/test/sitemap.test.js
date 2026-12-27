import { sitemap } from '@nav-router/plugins/sitemap';
import { createRouter, setRouter } from 'nav-router';
import { describe, expect, it } from 'vitest';

const isSignedIn = ({ user }) => Boolean(user);

const site = {
  index: { title: 'Home' },
  routes: {
    pricing: { path: '/pricing', title: 'Pricing' },
    changelog: { path: '/changelog', title: ({ data }) => data.latest.title },
    settings: {
      path: '/settings',
      routes: {
        billing: { path: '/settings/billing', title: 'Billing', permission: isSignedIn },
      },
    },
    plans: { path: '/plans', redirect: 'pricing' },
  },
};

describe('sitemap()', () => {
  const entries = createRouter(site).sitemap();
  const entryOf = (name) => entries.find((entry) => entry.name === name);

  it('lists every route by its name and path', () => {
    const paths = Object.fromEntries(entries.filter((entry) => entry.name).map(({ name, path }) => [name, path]));
    expect(paths).toEqual({
      pricing: '/pricing',
      changelog: '/changelog',
      settings: '/settings',
      billing: '/settings/billing',
      plans: '/plans',
    });
  });

  it('lists the index route at the path of its section', () => {
    expect(entries).toContainEqual(expect.objectContaining({ type: 'index', path: '/', title: 'Home' }));
  });

  it('tells a section from a route by type', () => {
    expect(entryOf('settings').type).toBe('section');
    expect(entryOf('billing').type).toBe('route');
  });

  it('gives the title of a route, and null when a function computes it', () => {
    expect(entryOf('pricing').title).toBe('Pricing');
    expect(entryOf('changelog').title).toBeNull();
  });

  it('marks the routes that have a permission guard', () => {
    expect(entryOf('billing').permission).toBe(true);
    expect(entryOf('pricing').permission).toBe(false);
  });

  it('gives the redirect of a route, and null when it has none', () => {
    expect(entryOf('plans').redirect).toBe('pricing');
    expect(entryOf('pricing').redirect).toBeNull();
  });

  it('prepends base to each path', () => {
    const paths = createRouter({ base: '/docs', ...site }).sitemap().map((entry) => entry.path);
    expect(paths).toContain('/docs/settings/billing');
    expect(paths.every((path) => path.startsWith('/docs'))).toBe(true);
  });

  it('lists the routes of the app when it is imported from the plugin', () => {
    setRouter(createRouter(site));
    expect(sitemap()).toEqual(entries);
    setRouter(null);
  });
});
