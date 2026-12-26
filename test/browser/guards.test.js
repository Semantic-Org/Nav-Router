import { canAccess } from 'nav-router';
import { afterEach, describe, expect, it } from 'vitest';

import { closeApp, openApp, shown } from './helpers/app.js';

const home = { path: '/', view: () => 'Home' };
const signIn = { path: '/sign-in', view: () => 'Sign in' };
const addressBar = () => location.pathname + location.search + location.hash;

afterEach(closeApp);

describe('redirect', () => {
  const routes = {
    home,
    profile: { path: '/settings/profile', view: () => 'Profile' },
    members: { path: '/teams/:org/members', view: ({ params }) => `Members of ${params.org}` },
  };

  it('leads to a route name, a path, or what its function returns', async () => {
    const router = await openApp('/', {
      user: { team: 'acme' },
      routes: {
        ...routes,
        settings: { path: '/settings', redirect: 'profile' },
        account: { path: '/account', redirect: '/settings/profile' },
        dashboard: { path: '/dashboard', redirect: ({ user }) => `/teams/${user.team}/members` },
      },
    });
    router.navigate('/settings');
    await expect.poll(shown).toBe('Profile');
    expect(addressBar()).toBe('/settings/profile');
    router.navigate('/dashboard');
    await expect.poll(shown).toBe('Members of acme');
    expect(addressBar()).toBe('/teams/acme/members');
    router.navigate('/account');
    await expect.poll(shown).toBe('Profile');
  });

  it('passes on the params that both routes have', async () => {
    const router = await openApp('/', { routes: { ...routes, org: { path: '/org/:org', redirect: 'members' } } });
    router.navigate('/org/globex');
    await expect.poll(shown).toBe('Members of globex');
  });

  it('keeps base when it leads to a route name', async () => {
    const router = await openApp('/app', {
      base: '/app',
      routes: { ...routes, settings: { path: '/settings', redirect: 'profile' } },
    });
    router.navigate('/app/settings');
    await expect.poll(shown).toBe('Profile');
    expect(addressBar()).toBe('/app/settings/profile');
  });

  it('takes the #hash along to a route name or path', async () => {
    const router = await openApp('/', {
      routes: {
        home,
        setup: { path: '/setup', redirect: 'install' },
        manual: { path: '/manual', redirect: '/docs/install' },
        install: { path: '/docs/install', view: () => 'Install' },
      },
    });
    router.navigate('/setup#linux');
    await expect.poll(addressBar).toBe('/docs/install#linux');
    await router.navigate('home');
    router.navigate('/manual#linux');
    await expect.poll(addressBar).toBe('/docs/install#linux');
  });

  it('follows one redirect to the next', async () => {
    const router = await openApp('/', {
      routes: {
        ...routes,
        preferences: { path: '/preferences', redirect: 'settings' },
        settings: { path: '/settings', redirect: 'profile' },
      },
    });
    router.navigate('/preferences');
    await expect.poll(shown).toBe('Profile');
  });

  it('opens the page when its function returns null', async () => {
    const router = await openApp('/', {
      routes: { ...routes, welcome: { path: '/welcome', redirect: () => null, view: () => 'Welcome' } },
    });
    await router.navigate('/welcome');
    expect(shown()).toBe('Welcome');
  });

  it('leaves no history entry for the address in between', async () => {
    const router = await openApp('/', { routes: { ...routes, settings: { path: '/settings', redirect: 'profile' } } });
    router.navigate('/settings');
    await expect.poll(shown).toBe('Profile');
    router.back();
    await expect.poll(shown).toBe('Home');
  });

  it('lets a second Back go past a page that redirected the first', async () => {
    let isPublished = false;
    const router = await openApp('/', {
      routes: {
        ...routes,
        draft: { path: '/draft', redirect: () => (isPublished ? 'post' : null), view: () => 'Draft' },
        post: { path: '/post', view: () => 'Post' },
      },
    });
    await router.navigate('draft');
    await router.navigate('profile');
    isPublished = true;
    router.back();
    await expect.poll(shown).toBe('Post');
    router.back();
    await expect.poll(shown).toBe('Home');
  });
});

describe('permission', () => {
  it('of a section covers the pages below it, and runs before any data()', async () => {
    const loaded = [];
    const load = (name) => () => {
      loaded.push(name);
      return {};
    };
    const router = await openApp('/', {
      statusViews: { forbidden: () => 'No access' },
      routes: {
        home,
        admin: {
          path: '/admin',
          permission: async ({ user }) => {
            await new Promise((resolve) => setTimeout(resolve, 20));
            return user?.role === 'admin';
          },
          data: load('section'),
          routes: { users: { path: '/admin/users', data: load('page'), view: () => 'Users' } },
        },
      },
    });
    await router.navigate('users');
    expect(shown()).toBe('No access');
    expect(loaded).toEqual([]);

    router.user = { role: 'admin' };
    await expect.poll(shown).toBe('Users');
    expect(loaded).toEqual(['section', 'page']);
  });

  it('sends a signed-out user to signInRoute, with path, query and hash in returnTo', async () => {
    const router = await openApp('/', {
      signInRoute: 'signIn',
      routes: {
        home,
        signIn,
        billing: { path: '/billing', permission: ({ user }) => Boolean(user), view: () => 'Billing' },
      },
    });
    router.navigate('/billing?plan=pro#cards');
    await expect.poll(shown).toBe('Sign in');
    expect(location.pathname).toBe('/sign-in');
    expect(router.current.query.returnTo).toBe('/billing?plan=pro#cards');
  });

  it('shows a signed-in user the forbidden view inside the layouts, and keeps the URL', async () => {
    const router = await openApp('/', {
      user: { name: 'Mo', role: 'member' },
      signInRoute: 'signIn',
      statusViews: { forbidden: ({ user }) => `Not for ${user.name}` },
      routes: {
        home,
        signIn,
        settings: {
          path: '/settings',
          layout: () => 'Settings: <slot></slot>',
          routes: {
            billing: {
              path: '/settings/billing',
              permission: ({ user }) => user.role === 'admin',
              view: () => 'Billing',
            },
          },
        },
      },
    });
    await router.navigate('billing');
    expect(shown()).toBe('Settings: Not for Mo');
    expect(location.pathname).toBe('/settings/billing');
  });

  it('lets nobody in when it throws, and calls onError', async () => {
    const errors = [];
    const router = await openApp('/', {
      onError: (error) => {
        errors.push(error.message);
      },
      routes: {
        home,
        admin: {
          path: '/admin',
          permission: () => {
            throw new Error('no answer from the server');
          },
          view: () => 'Admin',
        },
      },
    });
    router.navigate('admin');
    await expect.poll(() => errors).toEqual(['no answer from the server']);
    expect(shown()).not.toContain('Admin');
  });
});

describe('returnTo', () => {
  it.each([
    ['https://example.com/'],
    ['//example.com/'],
  ])('is dropped when it leads to another origin, as in %s', async (address) => {
    const router = await openApp(`/sign-in?returnTo=${encodeURIComponent(address)}`, { routes: { signIn } });
    expect(router.current.query.returnTo).toBeUndefined();
  });
});

describe('identity', () => {
  it('sets router.user before the guards run', async () => {
    const seen = [];
    await openApp('/account', {
      identity: async () => {
        await new Promise((resolve) => setTimeout(resolve, 20));
        return { name: 'Ada' };
      },
      routes: {
        account: {
          path: '/account',
          permission: ({ user }) => {
            seen.push(user?.name);
            return Boolean(user);
          },
          view: ({ user }) => `Account of ${user.name}`,
        },
      },
    });
    expect(shown()).toBe('Account of Ada');
    expect(seen).toEqual(['Ada']);
  });

  it('is asked again by reload()', async () => {
    let asked = 0;
    const router = await openApp('/', {
      identity: () => ({ visit: ++asked }),
      routes: { home: { path: '/', view: ({ user }) => `Visit ${user.visit}` } },
    });
    expect(shown()).toBe('Visit 1');
    await router.reload();
    expect(shown()).toBe('Visit 2');
  });
});

describe('router.user', () => {
  const guarded = {
    user: { name: 'Ada' },
    signInRoute: 'signIn',
    routes: {
      home,
      signIn,
      account: {
        path: '/account',
        permission: ({ user }) => Boolean(user),
        view: ({ user }) => `Account of ${user.name}`,
      },
    },
  };

  it('sends the user from a guarded page to signInRoute when it is set to null', async () => {
    const router = await openApp('/account', guarded);
    expect(shown()).toBe('Account of Ada');
    router.user = null;
    await expect.poll(shown).toBe('Sign in');
    expect(router.current.query.returnTo).toBe('/account');
  });

  it('goes where navigate() leads when that is called right after', async () => {
    const router = await openApp('/sign-in', { ...guarded, user: null });
    router.user = { name: 'Grace' };
    await router.navigate('account');
    expect(shown()).toBe('Account of Grace');
  });
});

describe('canAccess()', () => {
  const team = {
    path: '/teams/:org',
    permission: ({ user, params }) => user?.org === params.org,
    routes: {
      members: { path: '/teams/:org/members', view: () => 'Members' },
      billing: { path: '/teams/:org/billing', permission: ({ user }) => user.role === 'owner', view: () => 'Billing' },
      audit: { path: '/teams/:org/audit', permission: async ({ user }) => user.role === 'owner', view: () => 'Audit' },
    },
  };

  it('asks the guards of the sections above a route too', async () => {
    await openApp('/', { user: { org: 'acme', role: 'member' }, routes: { home, team } });
    expect(canAccess('members', { org: 'acme' })).toBe(true);
    expect(canAccess('members', { org: 'globex' })).toBe(false);
    expect(canAccess('billing', { org: 'acme' })).toBe(false);
  });

  it('returns a boolean, or a promise when a guard is async', async () => {
    await openApp('/', { user: { org: 'acme', role: 'owner' }, routes: { home, team } });
    expect(canAccess('billing', { org: 'acme' })).toBe(true);
    const answer = canAccess('audit', { org: 'acme' });
    expect(answer).toBeInstanceOf(Promise);
    expect(await answer).toBe(true);
  });
});
