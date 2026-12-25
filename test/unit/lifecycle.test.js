import { Router, View } from 'nav-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const log = [];

class CountingView extends View {
  findSlot() {
    return {};
  }
  open() {}
  get nodes() {
    return [];
  }
  create({ view, context }) {
    log.push(`create ${view.label}`);
    this.shown = view.read?.(context);
  }
  update(context) {
    log.push(`update ${this.view.label}`);
    this.shown = this.view.read?.(context);
  }
  destroy() {
    log.push(`destroy ${this.view.label}`);
    super.destroy();
  }
}

class TestRouter extends Router {
  static View = CountingView;
}

const view = (label, read) => ({ label, read });

async function go(app, path, navigationType = 'push') {
  const matched = app.match(`http://localhost${path}`);
  const event = { navigationType, destination: { key: null }, signal: new AbortController().signal };
  app.intercepted(matched, event);
  const work = app.begin(matched, event);
  app.commitRoute(matched);
  await app.afterCommit(work, event, { precommitRan: false });
  app.settled(event);
  return log.splice(0);
}

describe('router lifecycle regressions', () => {
  beforeEach(() => {
    log.length = 0;
    globalThis.location = { href: 'http://localhost/', origin: 'http://localhost' };
  });

  afterEach(() => {
    delete globalThis.document;
  });

  it('keeps notifying later listeners when one returns false or throws', async () => {
    const errors = [];
    const heard = [];
    const app = new TestRouter({
      onError: (err) => errors.push(err.message),
      onChange: () => {
        throw new Error('onChange-boom');
      },
      routes: { a: { path: '/a', view: view('a') } },
    });
    app.subscribe(() => {
      heard.push('first');
      return false;
    });
    app.subscribe(() => {
      heard.push('second-throws');
      throw new Error('sub-boom');
    });
    app.subscribe(() => {
      heard.push('third');
    });

    app.notify();
    expect(heard).toEqual(['first', 'second-throws', 'third']);
    expect(errors).toEqual(['onChange-boom', 'sub-boom']);
  });

  it('keeps the page when async onRender throws and routes the error to onError', async () => {
    const errors = [];
    const app = new TestRouter({
      holdCommit: 0,
      loadingDelay: 0,
      loadingMin: 0,
      onError: (err) => errors.push(err.message),
      onRender: async (page) => {
        throw new Error(`render-boom:${page.route?.name}`);
      },
      routes: { a: { path: '/a', view: view('a') } },
    });
    globalThis.location.href = 'http://localhost/a';
    await app.start();

    expect(app.page?.status).toBe('ok');
    expect(app.page?.route.name).toBe('a');
    expect(errors).toEqual(['render-boom:a']);
    app.stop();
  });

  it('restores document.title on stop(), handles restart, and guards against hot-reload overlap', async () => {
    globalThis.document = { title: 'Site' };

    // 1. Restart after stop() restores original document.title so bare pages do not inherit stale title
    const app = new TestRouter({
      holdCommit: 0,
      loadingDelay: 0,
      loadingMin: 0,
      routes: {
        titled: { path: '/titled', title: 'Titled', view: view('titled') },
        bare: { path: '/bare', view: view('bare') },
      },
    });
    globalThis.location.href = 'http://localhost/titled';
    await app.start();
    expect(document.title).toBe('Titled');
    await go(app, '/bare');
    expect(document.title).toBe('Site');
    await go(app, '/titled');
    expect(document.title).toBe('Titled');
    app.stop();
    expect(document.title).toBe('Site');

    globalThis.location.href = 'http://localhost/bare';
    await app.start();
    await go(app, '/titled');
    await go(app, '/bare');
    expect(document.title).toBe('Site');
    app.stop();

    // 2. Hot reload: new router starts BEFORE old router stops -> old stop() must NOT overwrite new title
    document.title = 'Doc';
    const oldRouter = new TestRouter({
      holdCommit: 0,
      loadingDelay: 0,
      loadingMin: 0,
      routes: { a: { path: '/a', title: 'Old A', view: view('old') } },
    });
    globalThis.location.href = 'http://localhost/a';
    await oldRouter.start();
    expect(document.title).toBe('Old A');

    const newRouter = new TestRouter({
      holdCommit: 0,
      loadingDelay: 0,
      loadingMin: 0,
      routes: { a: { path: '/a', title: 'New A', view: view('new') } },
    });
    await newRouter.start();
    expect(document.title).toBe('New A');

    oldRouter.stop();
    expect(document.title).toBe('New A');
    newRouter.stop();
    expect(document.title).toBe('Old A');

    // 3. Untitled app preserves manual document.title on stop()
    document.title = 'Initial';
    const untitled = new TestRouter({
      holdCommit: 0,
      loadingDelay: 0,
      loadingMin: 0,
      routes: { a: { path: '/a', view: view('a') } },
    });
    await untitled.start();
    document.title = 'Manual';
    untitled.stop();
    expect(document.title).toBe('Manual');

    // 4. stop() before start() does not clobber document.title
    document.title = 'BeforeStart';
    const unstarted = new TestRouter({ routes: { a: { path: '/a', title: 'A' } } });
    unstarted.stop();
    expect(document.title).toBe('BeforeStart');
  });

  it('updates view, layout, and slots once each when an undeclared query key changes', async () => {
    const app = new TestRouter({
      holdCommit: 0,
      loadingDelay: 0,
      loadingMin: 0,
      routes: {
        leafy: {
          path: '/leafy',
          layout: view('leafy-layout'),
          slots: { side: view('leafy-side') },
          view: view('leafy', (ctx) => ctx.query.tab),
        },
      },
    });
    globalThis.location.href = 'http://localhost/leafy';
    await app.start();
    log.splice(0);

    const told = await go(app, '/leafy?tab=two');
    expect(told.filter((l) => l === 'update leafy')).toHaveLength(1);
    expect(told.filter((l) => l === 'update leafy-layout')).toHaveLength(1);
    expect(told.filter((l) => l === 'update leafy-side')).toHaveLength(1);
    app.stop();
  });

  it('keeps window.router console shape clean: documentTitle initialized in constructor, no activeSignal', () => {
    const app = new TestRouter({ routes: { a: { path: '/a' } } });
    const keys = Object.keys(app);
    expect(keys).toContain('documentTitle');
    expect(keys).not.toContain('activeSignal');
    expect(app.documentTitle).toBeNull();
  });
});
