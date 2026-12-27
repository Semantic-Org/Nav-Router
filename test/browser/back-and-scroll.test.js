import { replace } from 'nav-router';
import { afterEach, describe, expect, it } from 'vitest';

import { closeApp, openApp, setAddress, shown } from './helpers/app.js';

// a test that goes Back belongs in this file, and one that clicks away from a page that still loads in another. each file
// runs in a frame of its own, and there Firefox crashes when such a click comes after a Back and a replaced address,
// which every openApp() is. it does so without a router too

const routes = {
  home: { path: '/', view: () => 'Home' },
  member: { path: '/members/:id', view: ({ params }) => `Member ${params.id}` },
};

afterEach(closeApp);

describe('replace()', () => {
  it('leaves no history entry for the page before it', async () => {
    const router = await openApp('/', { routes });
    await router.navigate('member', { id: 1 });
    await replace('member', { id: 2 });
    expect(shown()).toBe('Member 2');
    await router.back();
    expect(shown()).toBe('Home');
  });
});

describe('redirect', () => {
  it('leaves no history entry for the address in between', async () => {
    const router = await openApp('/', { routes: { ...routes, me: { path: '/me', redirect: '/members/7' } } });
    router.navigate('/me');
    await expect.poll(shown).toBe('Member 7');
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
    await router.navigate('member', { id: 1 });
    isPublished = true;
    router.back();
    await expect.poll(shown).toBe('Post');
    router.back();
    await expect.poll(shown).toBe('Home');
  });
});

describe('back()', () => {
  it('goes to its fallback when no page of the app comes before', async () => {
    await setAddress('/another-app', { history: 'push' });
    await setAddress('/members/1', { history: 'push' });
    const router = await openApp('/members/1', { routes });
    await router.back('member', { id: 9 });
    expect(shown()).toBe('Member 9');
  });
});
