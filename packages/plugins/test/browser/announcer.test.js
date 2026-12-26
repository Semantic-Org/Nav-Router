import '@nav-router/plugins/announcer';
import { afterEach, describe, expect, it } from 'vitest';

import { closeApp, openApp, shown } from './helpers/app.js';

const routes = {
  members: { path: '/members', title: 'Members', view: () => '<h1>Members</h1>' },
  billing: { path: '/settings/billing', title: 'Billing settings', query: { page: 1 }, view: () => '<h1>Billing</h1>' },
  reports: { path: '/reports', view: () => '<h1>Reports</h1>' },
};

const region = () => document.querySelector('[aria-live]');

// what a screen reader hears: each text the live region is given
let heard;
const screenReader = new MutationObserver((changes) => {
  for (const { target, addedNodes } of changes) {
    if (target.matches('[aria-live]')) {
      heard.push(...Array.from(addedNodes, (text) => text.data));
    }
  }
});

const open = (url, options) => {
  heard = [];
  screenReader.observe(document.body, { childList: true, subtree: true });
  return openApp(url, options);
};

// a page that takes its time, until arrive() is called
let arrive = () => {};
const invoices = {
  path: '/invoices',
  title: 'Invoices',
  data: () => new Promise((resolve) => (arrive = resolve)),
  view: () => '<h1>Invoices</h1>',
};

afterEach(async () => {
  arrive({});
  await closeApp();
  screenReader.disconnect();
});

describe('the live region', () => {
  it('says the title of a new page once it shows', async () => {
    const router = await open('/members', { routes });
    await router.navigate('billing');
    await expect.poll(() => heard).toEqual(['Billing settings']);
  });

  it('says the path of a page that has no title', async () => {
    const router = await open('/members', { routes });
    await router.navigate('reports');
    await expect.poll(() => heard).toEqual(['/reports']);
  });

  it('says nothing for the first page, a #hash link or a query that keeps the title', async () => {
    const router = await open('/settings/billing', { routes });
    await router.navigate('billing', {}, { hash: 'invoices' });
    await router.navigate('billing', { page: 2 });
    await router.navigate('members');
    await expect.poll(() => heard).toEqual(['Members']);
  });

  it('says nothing while a loading view shows, and the title when the page is there', async () => {
    const router = await open('/members', {
      loadingDelay: 0,
      statusViews: { loading: () => '<p>Loading</p>' },
      routes: { ...routes, invoices },
    });
    const landed = router.navigate('invoices');
    await expect.poll(shown).toBe('Loading');
    expect(heard).toEqual([]);

    arrive({});
    await landed;
    await expect.poll(() => heard).toEqual(['Invoices']);
  });

  it('says that a page was not found', async () => {
    const router = await open('/members', {
      statusViews: { notFound: () => '<h1>No such post</h1>' },
      routes: { ...routes, post: { path: '/blog/:slug', data: ({ notFound }) => notFound() } },
    });
    await router.navigate('post', { slug: 'gone' });
    await expect.poll(() => heard).toEqual([expect.stringContaining('Not found')]);
  });

  it('says that a page was refused', async () => {
    const router = await open('/members', {
      statusViews: { forbidden: () => '<h1>Admins only</h1>' },
      routes: { ...routes, admin: { path: '/admin', permission: () => false } },
    });
    await router.navigate('admin');
    await expect.poll(() => heard).toEqual([expect.stringContaining('Access denied')]);
  });

  it('is polite when politeness is not set', async () => {
    await open('/members', { routes });
    expect(region().getAttribute('aria-live')).toBe('polite');
  });

  it('is as assertive as politeness says', async () => {
    await open('/members', { announcer: { politeness: 'assertive' }, routes });
    expect(region().getAttribute('aria-live')).toBe('assertive');
  });

  it('says what format returns, and nothing when that is empty', async () => {
    const router = await open('/members', {
      announcer: { format: (page) => (page.title ? `Showing ${page.title}` : '') },
      routes,
    });
    await router.navigate('reports');
    await router.navigate('billing');
    await expect.poll(() => heard).toEqual(['Showing Billing settings']);
  });

  it('is removed by router.stop()', async () => {
    const router = await open('/members', { routes });
    router.stop();
    expect(region()).toBeNull();
  });
});
