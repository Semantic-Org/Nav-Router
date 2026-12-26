import '@nav-router/plugins/view-transitions';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { closeApp, openApp, shown } from './helpers/app.js';

const routes = {
  projects: { path: '/projects', view: () => '<h1>Projects</h1>' },
  project: { path: '/projects/:slug', view: ({ params }) => `<h1>${params.slug}</h1>` },
};

// what was on screen as each view transition began
let began;

// a page that takes its time, until arrive() is called
let arrive = () => {};
const reports = {
  path: '/reports',
  data: () => new Promise((resolve) => (arrive = resolve)),
  view: () => '<h1>Reports</h1>',
};

beforeEach(() => {
  began = [];
  const start = document.startViewTransition;
  vi.spyOn(document, 'startViewTransition').mockImplementation((update) => {
    began.push(shown());
    return start.call(document, update);
  });
});

afterEach(async () => {
  arrive({});
  await closeApp();
  vi.restoreAllMocks();
});

describe('a change of page', () => {
  it('runs in a view transition, which begins on the old page and ends on the new one', async () => {
    const router = await openApp('/projects', { routes });
    await router.navigate('project', { slug: 'atlas' });
    expect(began).toEqual(['Projects']);
    expect(shown()).toBe('atlas');
  });

  it('starts none for the first page', async () => {
    await openApp('/projects', { routes });
    expect(began).toEqual([]);
  });

  it('starts none for a loading view, and one when the page is there', async () => {
    const router = await openApp('/projects', {
      loadingDelay: 0,
      statusViews: { loading: () => '<p>Loading</p>' },
      routes: { ...routes, reports },
    });
    const landed = router.navigate('reports');
    await expect.poll(shown).toBe('Loading');
    expect(began).toEqual([]);

    arrive({});
    await landed;
    expect(began).toEqual(['Loading']);
    expect(shown()).toBe('Reports');
  });

  it('shows the page in a browser without view transitions', async () => {
    vi.spyOn(document, 'startViewTransition', 'get').mockReturnValue(undefined);
    const router = await openApp('/projects', { routes });
    await router.navigate('project', { slug: 'atlas' });
    expect(shown()).toBe('atlas');
  });
});
