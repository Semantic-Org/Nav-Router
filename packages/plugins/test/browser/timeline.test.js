import '@nav-router/plugins/timeline';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { closeApp, openApp } from './helpers/app.js';

const routes = {
  members: { path: '/members', view: () => '<h1>Members</h1>' },
  billing: {
    path: '/settings/billing',
    permission: () => true,
    data: () => ({ plan: 'team' }),
    view: () => '<h1>Billing</h1>',
  },
};

// what the Performance panel draws on a track: each measure with its group, and its properties by name
const spans = (track) =>
  performance.getEntriesByType('measure')
    .filter(({ detail }) => detail?.devtools?.track === track)
    .map(({ name, detail: { devtools } }) => ({
      name,
      trackGroup: devtools.trackGroup,
      properties: Object.fromEntries(devtools.properties ?? []),
    }));

beforeEach(() => {
  performance.clearMeasures();
});

afterEach(closeApp);

describe('the navigation track', () => {
  it('has the first page and each navigation, with its route and status', async () => {
    const router = await openApp('/members', { routes });
    await router.navigate('billing');
    expect(spans('navigation')).toMatchObject([
      { name: 'router:start', properties: { route: 'members', status: 'ok' } },
      { name: 'router:navigate billing', properties: { route: 'billing', status: 'ok' } },
    ]);
  });
});

describe('the cascade track', () => {
  it('has the guards, data and render of a navigation', async () => {
    const router = await openApp('/members', { routes });
    performance.clearMeasures();
    await router.navigate('billing');
    expect(spans('cascade').map((span) => span.name).sort()).toEqual(['router:data', 'router:guards', 'router:render']);
  });
});

describe('timelineGroup', () => {
  it('names the track group', async () => {
    await openApp('/members', { timelineGroup: 'admin', routes });
    expect(spans('navigation')[0].trackGroup).toBe('admin');
  });

  it('is router when it is not set', async () => {
    await openApp('/members', { routes });
    expect(spans('navigation')[0].trackGroup).toBe('router');
  });
});
