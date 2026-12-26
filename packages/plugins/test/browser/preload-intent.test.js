import { preload } from '@nav-router/plugins/preload-intent';
import { lazy } from 'nav-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';

import { closeApp, openApp } from './helpers/app.js';

const links = `
  <a id="analytics" href="/teams/acme/analytics">Analytics</a>
  <a id="download" href="/teams/acme/analytics" download>Export</a>
  <a id="external" href="/teams/acme/analytics" rel="external">Old analytics</a>
  <a id="window" href="/teams/acme/analytics" target="_blank">In a new window</a>
  <a id="elsewhere" href="https://example.com/teams/acme/analytics">Elsewhere</a>`;

let chunk;
let permission;
let data;

const open = async () => {
  chunk = vi.fn(async () => ({ default: () => '<h1>Analytics</h1>' }));
  permission = vi.fn(() => true);
  data = vi.fn(() => ({}));
  const router = await openApp('/', {
    layout: () => `<main><slot></slot></main><nav hidden>${links}</nav>`,
    index: { view: () => '<h1>Home</h1>' },
    routes: {
      analytics: { path: '/teams/:org/analytics', permission, data, view: lazy(chunk) },
    },
  });
  // the pointer is where the last test left it, so it is put on the heading before the links are there
  await userEvent.hover(document.querySelector('h1'));
  document.querySelector('nav').hidden = false;
  return router;
};

const link = (id) => document.getElementById(id);
const shown = () => document.querySelector('main').textContent;

afterEach(async () => {
  await closeApp();
  delete navigator.connection;
});

describe('a link that is hovered, focused or touched', () => {
  it.each([
    ['hovered', (element) => userEvent.hover(element)],
    ['focused', (element) => element.focus()],
    ['touched', (element) => element.dispatchEvent(new Event('touchstart', { bubbles: true }))],
  ])('loads the lazy view of its page when it is %s', async (_, act) => {
    await open();
    await act(link('analytics'));
    await expect.poll(() => chunk).toHaveBeenCalledTimes(1);
  });

  it('shows the page when it is then clicked, and loads the view no second time', async () => {
    await open();
    await userEvent.hover(link('analytics'));
    await expect.poll(() => chunk).toHaveBeenCalledTimes(1);
    await userEvent.click(link('analytics'));
    await expect.poll(shown).toBe('Analytics');
    expect(chunk).toHaveBeenCalledTimes(1);
  });

  it('runs no guard and no data(), and stays on the page', async () => {
    await open();
    await userEvent.hover(link('analytics'));
    await expect.poll(() => chunk).toHaveBeenCalled();
    expect(permission).not.toHaveBeenCalled();
    expect(data).not.toHaveBeenCalled();
    expect(location.pathname).toBe('/');
    expect(shown()).toBe('Home');
  });

  it('loads nothing when the browser saves data', async () => {
    Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true });
    await open();
    await userEvent.hover(link('analytics'));
    expect(chunk).not.toHaveBeenCalled();
  });

  it.each([
    ['a download', 'download'],
    ['rel="external"', 'external'],
    ['another window', 'window'],
    ['another origin', 'elsewhere'],
  ])('loads nothing for a link with %s', async (_, id) => {
    await open();
    await userEvent.hover(link(id));
    expect(chunk).not.toHaveBeenCalled();
  });
});

describe('preload()', () => {
  it('loads the lazy views of a route without opening it', async () => {
    const router = await open();
    await router.preload('analytics', { org: 'acme' });
    expect(chunk).toHaveBeenCalledTimes(1);
    expect(location.pathname).toBe('/');
  });

  it('loads the lazy views of a route of the app when it is imported from the plugin', async () => {
    await open();
    await preload('analytics', { org: 'acme' });
    expect(chunk).toHaveBeenCalledTimes(1);
  });
});
