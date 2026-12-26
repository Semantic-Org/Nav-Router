import { sitemap } from '@nav-router/plugins/sitemap';
import { createRouter, setRouter } from 'nav-router';
import { describe, expect, it } from 'vitest';

const isSignedIn = ({ user }) => Boolean(user);

const site = {
  index: { title: 'Home' },
  routes: {
    pricing: { path: '/pricing', title: 'Pricing' },
    post: { path: '/blog/:slug', title: ({ data }) => data.post.title },
    team: {
      path: '/teams/:org',
      routes: {
        members: { path: '/teams/:org/members', title: 'Members' },
      },
    },
    billing: { path: '/settings/billing', title: 'Billing', permission: isSignedIn },
    plans: { path: '/plans', redirect: 'pricing' },
  },
};

describe('sitemap()', () => {
  const entries = createRouter(site).sitemap();
  const entryOf = (name) => entries.find((entry) => entry.name === name);

  it('lists every route by its name and path, with :params as they are written', () => {
    const paths = Object.fromEntries(entries.filter((entry) => entry.name).map(({ name, path }) => [name, path]));
    expect(paths).toEqual({
      pricing: '/pricing',
      post: '/blog/:slug',
      team: '/teams/:org',
      members: '/teams/:org/members',
      billing: '/settings/billing',
      plans: '/plans',
    });
  });

  it('lists the index route at the path of its section', () => {
    expect(entries).toContainEqual(expect.objectContaining({ type: 'index', path: '/', title: 'Home' }));
  });

  it('tells a section from a route by type', () => {
    expect(entryOf('team').type).toBe('section');
    expect(entryOf('members').type).toBe('route');
  });

  it('gives the title of a route, and null when a function computes it', () => {
    expect(entryOf('pricing').title).toBe('Pricing');
    expect(entryOf('post').title).toBeNull();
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
    expect(paths).toContain('/docs/blog/:slug');
    expect(paths.every((path) => path.startsWith('/docs'))).toBe(true);
  });

  it('reads the router given to setRouter() when it is imported on its own', () => {
    setRouter(createRouter(site));
    expect(sitemap()).toEqual(entries);
    setRouter(null);
  });
});
