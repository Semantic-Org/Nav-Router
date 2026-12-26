import '@nav-router/plugins/chunk-reload';
import '@nav-router/plugins/preload-intent';
import { lazy } from 'nav-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';

import { closeApp, openApp } from './helpers/app.js';

// a view whose file a deploy has taken off the server
const gone = () => Promise.reject(new TypeError('Failed to fetch dynamically imported module'));

let onError;
let documentLoads;

// starts the app as a document at this URL does. loading another document would end the test, so chunkReload.reload
// notes each one in the browser's place
const open = (url) => {
  onError = vi.fn();
  return openApp(url, {
    onError,
    chunkReload: { reload: (address) => documentLoads.push(new URL(address).pathname) },
    layout: () => '<a href="/reports">Reports</a><main><slot></slot></main>',
    statusViews: { error: () => '<h1>Something went wrong</h1>' },
    index: { view: () => '<h1>Home</h1>' },
    routes: {
      reports: { path: '/reports', view: lazy(gone) },
    },
  });
};

const clickReports = () => userEvent.click(document.querySelector('a'));
const shown = () => document.querySelector('main').textContent;

beforeEach(() => {
  documentLoads = [];
});

afterEach(async () => {
  await closeApp();
  sessionStorage.clear();
  vi.restoreAllMocks();
});

describe('a lazy view that can no longer be fetched', () => {
  it('loads the document at the URL of its page', async () => {
    await open('/');
    await clickReports();
    await expect.poll(() => documentLoads).toEqual(['/reports']);
    expect(onError).not.toHaveBeenCalled();
  });

  it('shows the error view and calls onError when the document it loaded cannot fetch the view either', async () => {
    await open('/');
    await clickReports();
    await expect.poll(() => documentLoads).toEqual(['/reports']);
    await closeApp();

    await open('/reports');
    expect(shown()).toBe('Something went wrong');
    expect(onError).toHaveBeenCalledTimes(1);
    expect(documentLoads).toEqual(['/reports']);
  });

  it('shows the error view and loads no document while the browser is offline', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    await open('/');
    await clickReports();
    await expect.poll(shown).toBe('Something went wrong');
    expect(onError).toHaveBeenCalledTimes(1);
    expect(documentLoads).toEqual([]);
  });

  it('loads no document when only a preload failed', async () => {
    const router = await open('/');
    await router.preload('reports').catch(() => {});
    await userEvent.hover(document.querySelector('a'));
    expect(documentLoads).toEqual([]);
    expect(shown()).toBe('Home');
  });
});
