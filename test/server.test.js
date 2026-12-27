import { createRouter } from 'nav-router';
import { renderPage } from 'nav-router/server';
import { describe, expect, it } from 'vitest';

const createApp = () =>
  createRouter({
    layout: () => '<aside><slot name="filters">No filters</slot></aside><main><slot></slot></main>',
    routes: {
      home: { path: '/', view: () => 'Home' },
      issues: { path: '/issues', slots: { filters: () => 'Open, Closed' }, view: () => 'Issues' },
    },
  });

describe('renderPage()', () => {
  it('renders a page inside its layout, with the view of a named slot in place of its fallback', async () => {
    const { status, html } = await renderPage('/issues', createApp);
    expect(status).toBe(200);
    expect(html).toBe(
      '<aside><slot name="filters" data-fallback="No filters">Open, Closed</slot></aside><main><slot>Issues</slot></main>',
    );
  });
});
