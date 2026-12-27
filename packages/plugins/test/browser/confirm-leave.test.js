import { confirmLeave } from '@nav-router/plugins/confirm-leave';
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { userEvent } from 'vitest/browser';

import { closeApp, leftToBrowser, openApp } from './helpers/app.js';

const question = 'Discard unsaved changes?';

// opens the list of posts, goes on to the editor of one and types in it
const edit = async (options) => {
  const router = await openApp('/posts', {
    layout: () => '<a href="/posts">Posts</a> <a href="https://example.com/">Help</a><main><slot></slot></main>',
    routes: {
      posts: { path: '/posts', view: () => '<h1>Posts</h1>' },
      edit: { path: '/posts/:id/edit', view: () => '<textarea></textarea>' },
    },
    ...options,
  });
  await router.navigate('edit', { id: 7 });
  await userEvent.fill(document.querySelector('textarea'), 'Half a post');
  return router;
};

const clickPosts = () => userEvent.click(document.querySelector('a'));
const clickHelp = () => userEvent.click(document.querySelector('a[href^="https"]'));
const shown = () => document.querySelector('main').textContent;
const typed = () => document.querySelector('textarea')?.value;

// a confirm of the app's own, which answers when answer() is called
let answer = () => {};
const askLater = () => new Promise((resolve) => (answer = resolve));

afterEach(async () => {
  answer(false);
  await closeApp();
  vi.restoreAllMocks();
});

describe('confirmLeave()', () => {
  it('asks once with its message when a link is clicked, and keeps the page when the answer is no', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await edit();
    confirmLeave(() => question);
    await clickPosts();
    expect(confirm.mock.calls).toEqual([[question]]);
    expect(location.pathname).toBe('/posts/7/edit');
    expect(typed()).toBe('Half a post');
  });

  it('opens the page of the link when the answer is yes', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    await edit();
    confirmLeave(() => question);
    await clickPosts();
    await expect.poll(shown).toBe('Posts');
    expect(location.pathname).toBe('/posts');
    expect(confirm).toHaveBeenCalledTimes(1);
  });

  it('asks for a link to another site too, and lets the browser go there only when the answer is yes', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await edit();
    confirmLeave(() => question);
    await clickHelp();
    expect(confirm.mock.calls).toEqual([[question]]);
    expect(leftToBrowser).toEqual([]);

    confirm.mockReturnValue(true);
    await clickHelp();
    expect(leftToBrowser).toEqual(['https://example.com/']);
    expect(confirm).toHaveBeenCalledTimes(2);
  });

  it('leaves without asking when it returns true, and stays without asking when it returns false', async () => {
    const confirm = vi.spyOn(window, 'confirm');
    let unsaved = true;
    await edit();
    confirmLeave(() => !unsaved);
    await clickPosts();
    expect(typed()).toBe('Half a post');

    unsaved = false;
    await clickPosts();
    await expect.poll(shown).toBe('Posts');
    expect(confirm).not.toHaveBeenCalled();
  });

  it('asks nothing for a #hash link on the page', async () => {
    const guard = vi.fn(() => question);
    const router = await edit();
    confirmLeave(guard);
    await router.navigate('edit', { id: 7 }, { hash: 'preview' });
    expect(location.hash).toBe('#preview');
    expect(guard).not.toHaveBeenCalled();
  });

  it('waits for a confirm that answers later, and keeps the page until then', async () => {
    const confirm = vi.fn(askLater);
    await edit({ confirm });
    confirmLeave(() => question);
    await clickPosts();
    expect(confirm.mock.calls).toEqual([[question, expect.anything()]]);
    expect(typed()).toBe('Half a post');

    answer(true);
    await expect.poll(shown).toBe('Posts');
    expect(confirm).toHaveBeenCalledTimes(1);
  });

  it('has the browser ask when the tab is closed', async () => {
    const closeTab = () => {
      const closing = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(closing);
      return closing;
    };
    await edit();
    expect(closeTab().defaultPrevented).toBe(false);

    confirmLeave(() => question);
    expect(closeTab().defaultPrevented).toBe(true);
  });

  it('asks no more once its cleanup was called or its signal aborted', async () => {
    const byCleanup = vi.fn(() => false);
    const bySignal = vi.fn(() => false);
    const controller = new AbortController();
    await edit();
    const cleanup = confirmLeave(byCleanup);
    confirmLeave(bySignal, { signal: controller.signal });
    cleanup();
    controller.abort();

    await clickPosts();
    await expect.poll(shown).toBe('Posts');
    expect(byCleanup).not.toHaveBeenCalled();
    expect(bySignal).not.toHaveBeenCalled();
  });

  it('keeps the page and calls onError when it throws', async () => {
    const onError = vi.fn();
    const lost = new Error('draft store is closed');
    await edit({ onError });
    confirmLeave(() => {
      throw lost;
    });
    await clickPosts();
    await expect.poll(() => onError.mock.calls[0]?.[0]).toBe(lost);
    expect(location.pathname).toBe('/posts/7/edit');
    expect(typed()).toBe('Half a post');
  });

  // a test that clicks away from a page that still loads belongs in another file. in one file, which is one frame,
  // Firefox crashes when such a click comes after a Back. test/browser/back-and-scroll.test.js has the whole of it
  it('asks once for Back too, and keeps the page when the answer is no', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await edit();
    confirmLeave(() => question);
    // in the frame a test runs in, no browser lets a Back be stopped. it lands, and the address is put back after it
    const moves = [];
    const note = () => moves.push(location.pathname);
    navigation.addEventListener('currententrychange', note);
    onTestFinished(() => navigation.removeEventListener('currententrychange', note));
    history.back();
    await expect.poll(() => moves.at(-1)).toBe('/posts/7/edit');
    expect(confirm.mock.calls).toEqual([[question]]);
    expect(typed()).toBe('Half a post');
  });
});

describe('canLeave', () => {
  let canLeave;

  const openDraft = () => {
    canLeave = vi.fn(() => true);
    return openApp('/drafts/1', {
      routes: {
        drafts: { path: '/drafts', view: () => '<h1>Drafts</h1>' },
        draft: { path: '/drafts/:id', query: { tab: 'write' }, canLeave, view: () => '<textarea></textarea>' },
      },
    });
  };

  it('is called for another page, another :param and a declared query key', async () => {
    const router = await openDraft();
    await router.navigate('drafts');
    expect(canLeave).toHaveBeenCalledTimes(1);
    await router.navigate('draft', { id: 1 });
    await router.navigate('draft', { id: 2 });
    expect(canLeave).toHaveBeenCalledTimes(2);
    await router.navigate('draft', { id: 2, tab: 'preview' });
    expect(canLeave).toHaveBeenCalledTimes(3);
  });

  it('keeps the page when it is false', async () => {
    const router = await openDraft();
    canLeave.mockReturnValue(false);
    await router.navigate('drafts');
    expect(location.pathname).toBe('/drafts/1');
  });
});
