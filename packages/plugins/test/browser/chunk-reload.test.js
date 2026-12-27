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

// starts the app as a document at this URL does. loading another document would end the test, so the app's own
// chunkReload.reload notes each one in the plugin's place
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

// starts the app of helpers/chunk-reload-frame.js in a frame, where the plugin can load a document and no test ends.
// the server has no page at /inbox, and the empty one it answers with is enough to start an app in
const openFrame = async () => {
  const frame = document.createElement('iframe');
  const arrived = new Promise((resolve) => frame.addEventListener('load', resolve, { once: true }));
  frame.src = '/inbox';
  document.body.append(frame);
  await arrived;
  const app = frame.contentDocument.createElement('script');
  app.type = 'module';
  app.src = new URL('./helpers/chunk-reload-frame.js', import.meta.url).href;
  frame.contentDocument.head.append(app);
  await expect.poll(() => frame.contentDocument.querySelector('a')).not.toBeNull();
  return frame;
};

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
    const frame = await openFrame();
    const { errors } = frame.contentWindow;
    frame.addEventListener('load', () => documentLoads.push(frame.contentWindow.location.pathname));
    frame.contentDocument.querySelector('a').click();
    await expect.poll(() => documentLoads).toEqual(['/reports']);
    expect([...errors]).toEqual([]);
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
