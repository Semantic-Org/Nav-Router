import { back, href, router } from '@nav-router/react';
import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';

const Layout = ({ children }) => (
  <div>
    <nav>
      <a href={href('home')}>Home</a>
      <a href={href('member', { id: 'ada' })}>Ada</a>
      <a href={href('admin')}>Admin</a>
    </nav>
    <main>{children}</main>
  </div>
);

function createApp({ user = null, loadMember } = {}) {
  return router({
    mount: '#app',
    user,
    signInRoute: 'signIn',
    holdCommit: '0ms',
    loadingDelay: '10ms',
    loadingMin: '0ms',
    layout: Layout,
    statusViews: { loading: () => <p role='status'>Loading member…</p> },
    index: { name: 'home', view: () => <h1>Home</h1> },
    routes: {
      member: {
        path: '/members/:id',
        data: ({ params, signal }) => loadMember(params.id, signal),
        view: ({ data }) => <h1>{data.member.name}</h1>,
      },
      admin: {
        path: '/admin',
        permission: ({ user }) => user?.role === 'admin',
        view: () => <h1>Admin panel</h1>,
      },
      signIn: {
        path: '/sign-in',
        query: { returnTo: '' },
        view: ({ query }) => <h1>Sign in (return: {query.returnTo})</h1>,
      },
    },
  });
}

describe('nav-router React app in Vitest browser mode', () => {
  let app;

  beforeEach(() => {
    history.replaceState(null, '', '/');
    document.body.innerHTML = '<div id="app"></div>';
  });

  afterEach(() => {
    app?.stop();
  });

  it('clicks a real link, shows loading for slow data(), and renders the next view', async () => {
    let finish;
    app = createApp({
      loadMember: (id) =>
        new Promise((resolve) => {
          finish = () => resolve({ member: { name: `Dr. ${id}` } });
        }),
    });
    await app.start();
    expect(screen.getByRole('heading', { name: 'Home' })).toBeTruthy();

    await userEvent.click(screen.getByRole('link', { name: 'Ada' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Loading member…');
    finish();
    expect(await screen.findByRole('heading', { name: 'Dr. ada' })).toBeTruthy();
    expect(location.pathname).toBe('/members/ada');

    await back().finished;
    expect(await screen.findByRole('heading', { name: 'Home' })).toBeTruthy();
    expect(location.pathname).toBe('/');
  });

  it('enforces a permission guard and redirects signed-out users to signInRoute', async () => {
    app = createApp({ user: null, loadMember: async () => ({ member: { name: '' } }) });
    await app.start();

    screen.getByRole('link', { name: 'Admin' }).click();

    expect(await screen.findByRole('heading', { name: 'Sign in (return: /admin)' })).toBeTruthy();
    expect(location.pathname).toBe('/sign-in');
  });

  it('allows an authorized user past the permission guard', async () => {
    app = createApp({ user: { role: 'admin' }, loadMember: async () => ({ member: { name: '' } }) });
    await app.start();

    screen.getByRole('link', { name: 'Admin' }).click();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Admin panel' })).toBeTruthy();
    });
    expect(location.pathname).toBe('/admin');
  });
});
