import { afterEach, beforeEach, describe, expect, it } from 'vitest';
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
