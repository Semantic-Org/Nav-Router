import { createRouter, getRouter } from 'nav-router';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';

// the browser's own Navigation API, which is taken away before the polyfill is imported. it still hears of a click
// that the polyfill has missed. that would load a document and end the test, so it is noted and stopped here
const own = Object.getOwnPropertyDescriptor(globalThis, 'navigation');
const browser = globalThis.navigation;
const documentLoads = [];
browser.addEventListener('navigate', (event) => {
  if (!event.destination.sameDocument) {
    documentLoads.push(event.destination.url);
    event.preventDefault();
  }
});

// taller than the window, so that a page has somewhere to scroll to
const tall = '<p style="height: 3000px"></p>';

const routes = {
  home: { path: '/', view: () => `<h1>Home</h1>${tall}` },
  member: { path: '/members/:id', view: ({ params }) => `<h1>Member ${params.id}</h1>${tall}` },
};

// starts an app at url, in an element of its own. the address is changed first, and the app starts when that is done
const openApp = async (url, options) => {
  navigation.addEventListener('navigate', (event) => event.intercept(), { once: true });
  await navigation.navigate(url, { history: 'replace' }).finished;
  document.body.innerHTML = '<div id="app"></div>';
  const router = createRouter({ mount: '#app', ...options });
  await router.start();
  return router;
};

const shown = () => document.querySelector('#app').textContent;

const clickLink = (href) => {
  document.body.insertAdjacentHTML('beforeend', `<a href="${href}">${href}</a>`);
  return userEvent.click(document.body.lastElementChild);
};

beforeAll(async () => {
  delete globalThis.navigation;
  performance.clearResourceTimings();
  await import('@nav-router/polyfill');
});

// a navigation still on its way lands first, so that it can't reach into the next test
afterEach(async () => {
  await navigation.transition?.finished.catch(() => {});
  getRouter()?.stop();
  document.body.innerHTML = '';
  documentLoads.length = 0;
});

afterAll(() => {
  globalThis.navigation.dispose();
  Object.defineProperty(globalThis, 'navigation', own);
});

describe('@nav-router/polyfill in a browser without window.navigation', () => {
  it('downloads the polyfill and puts it on window.navigation', () => {
    const downloads = performance.getEntriesByType('resource').map((entry) => entry.name);
    expect(downloads.some((url) => url.includes('polyfill/navigation.js'))).toBe(true);
    expect(globalThis.navigation).toBeDefined();
    expect(globalThis.navigation).not.toBe(browser);
  });

  it('opens the page of a link without loading a document', async () => {
    await openApp('/', { routes });
    await clickLink('/members/2');
    await expect.poll(shown).toBe('Member 2');
    expect(location.pathname).toBe('/members/2');
    expect(documentLoads).toEqual([]);
  });

  it('never shows a page that was overtaken', async () => {
    const report = Promise.withResolvers();
    const pages = [];
    const router = await openApp('/', {
      loadingDelay: 0,
      onRender: (page) => {
        pages.push(page.route.name);
      },
      routes: { ...routes, report: { path: '/report', data: () => report.promise, view: () => '<h1>Report</h1>' } },
    });
    router.navigate('report');
    await expect.poll(() => location.pathname).toBe('/report');
    await clickLink('/members/2');
    await expect.poll(shown).toBe('Member 2');
    report.resolve({});
    await router.navigate('home');
    expect(pages).not.toContain('report');
  });

  it('sends a signed-out user to signInRoute', async () => {
    const router = await openApp('/', {
      signInRoute: 'signIn',
      routes: {
        ...routes,
        signIn: { path: '/sign-in', view: () => '<h1>Sign in</h1>' },
        billing: { path: '/billing', permission: ({ user }) => Boolean(user), view: () => '<h1>Billing</h1>' },
      },
    });
    await router.navigate('billing');
    expect(shown()).toBe('Sign in');
    expect(location.pathname).toBe('/sign-in');
  });

  // the last test of the file: in one file, which is one frame, Firefox crashes when a link is clicked while a page
  // loads after a Back. test/browser/back-and-scroll.test.js has the whole of it
  it('goes Back and Forward to the page and its scroll position', async () => {
    const router = await openApp('/', { routes });
    scrollTo(0, 500);
    await router.navigate('member', { id: 2 });
    scrollTo(0, 200);
    // the polyfill keeps a page's place from its scroll event, which comes with the next frame. nobody is Back sooner
    await new Promise((resolve) => requestAnimationFrame(resolve));
    history.back();
    await expect.poll(shown).toBe('Home');
    await expect.poll(() => scrollY).toBe(500);

    history.forward();
    await expect.poll(shown).toBe('Member 2');
    await expect.poll(() => scrollY).toBe(200);
  });
});
