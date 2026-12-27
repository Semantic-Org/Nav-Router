import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { closeApp, openApp, shown } from './helpers/app.js';

afterEach(closeApp);

describe('data() that throws', () => {
  let errors;

  beforeEach(async () => {
    errors = [];
    await openApp('/', {
      layout: () => '<a href="/reports/sales">Sales</a> <a href="/members">Members</a> <slot></slot>',
      statusViews: { error: () => 'Something broke' },
      onError: (error) => {
        errors.push(error.message);
      },
      routes: {
        home: { path: '/', view: () => 'Home' },
        members: { path: '/members', view: () => 'Ada, Grace' },
        reports: {
          path: '/reports',
          layout: () => 'Reports: <slot></slot>',
          routes: {
            sales: {
              path: '/reports/sales',
              data: () => {
                throw new Error('the server is down');
              },
              view: () => 'Sales of the year',
            },
          },
        },
      },
    });
    await userEvent.click(page.getByRole('link', { name: 'Sales' }));
  });

  it('shows the error view inside the layouts, and calls onError once', async () => {
    await expect.poll(shown).toBe('Sales Members Reports: Something broke');
    expect(errors).toEqual(['the server is down']);
  });

  it('leaves the next link working', async () => {
    await expect.poll(shown).toContain('Something broke');
    await userEvent.click(page.getByRole('link', { name: 'Members' }));
    await expect.poll(shown).toBe('Sales Members Ada, Grace');
    expect(errors).toHaveLength(1);
  });
});

describe("cache: '30m'", () => {
  let router;
  let loads;

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    loads = 0;
    router = await openApp('/reports', {
      routes: {
        home: { path: '/', view: () => 'Home' },
        reports: {
          path: '/reports',
          cache: '30m',
          data: () => ({ count: ++loads }),
          view: ({ data }) => `Load ${data.count}`,
        },
      },
    });
    await router.navigate('/');
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the same data to a visit within 30 minutes', async () => {
    vi.advanceTimersByTime(29 * 60_000);
    await router.navigate('/reports');
    expect(shown()).toBe('Load 1');
  });

  it('loads again for a visit after 30 minutes', async () => {
    vi.advanceTimersByTime(31 * 60_000);
    await router.navigate('/reports');
    expect(shown()).toBe('Load 2');
  });
});
