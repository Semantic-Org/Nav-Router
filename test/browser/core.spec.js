import '@nav-router/plugins/announcer';
import '@nav-router/plugins/head';
import { isActive, isCurrent, router, update } from 'nav-router';
import { ReactiveRouter } from 'nav-router/reactive';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const assert = (cond, message) => {
  if (!cond) {
    throw new Error(message);
  }
};
const eq = (actual, expected, label) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${label}: got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`);
  }
};

// Minimal synchronous signal runtime to exercise ReactiveRouter (signals + effects) without framework build deps
function createSignalRuntime() {
  let activeEffect = null;
  const signal = (initial, { equals = Object.is } = {}) => {
    let value = initial;
    const subs = new Set();
    return {
      get() {
        if (activeEffect) {
          subs.add(activeEffect);
          activeEffect.deps.add(subs);
        }
        return value;
      },
      set(next) {
        if (!equals(value, next)) {
          value = next;
          for (const effect of [...subs]) {
            effect.run();
          }
        }
      },
      peek: () => value,
    };
  };
  const effect = (fn) => {
    let isFirst = true;
    const record = {
      deps: new Set(),
      disposed: false,
      run() {
        if (record.disposed) {
          return;
        }
        for (const dep of record.deps) {
          dep.delete(record);
        }
        record.deps.clear();
        const prev = activeEffect;
        activeEffect = record;
        try {
          fn(isFirst);
          isFirst = false;
        }
        finally {
          activeEffect = prev;
        }
      },
    };
    record.run();
    return () => {
      record.disposed = true;
      for (const dep of record.deps) {
        dep.delete(record);
      }
      record.deps.clear();
    };
  };
  const untrack = (fn) => {
    const prev = activeEffect;
    activeEffect = null;
    try {
      return fn();
    }
    finally {
      activeEffect = prev;
    }
  };
  class SignalRouter extends ReactiveRouter {
    createSignal(value, options) {
      return signal(value, options);
    }
    createReaction(fn) {
      return effect(fn);
    }
    untrack(fn) {
      return untrack(fn);
    }
  }
  return { signal, effect, SignalRouter };
}

const specs = [
  {
    name:
      'listeners returning false or throwing (onChange, subscribe, async onRender) keep the page and run later listeners',
    async fn() {
      const errors = [];
      const seen = [];
      window.__alive = true;
      const app = router({
        mount: '#app',
        attachGlobal: null,
        onChange() {
          throw new Error('onchange-boom');
        },
        onRender: async (page) => {
          await sleep(5);
          throw new Error(`onrender-boom:${page.route?.name}`);
        },
        onError: (err) => errors.push(err.message),
        layout: () => '<div id="shell"><div id="bar"></div><slot></slot></div>',
        index: { name: 'home', path: '/', view: () => '<p id="v">home</p>' },
        routes: {
          a: { path: '/a', view: () => '<p id="v">a</p>' },
        },
      });
      app.subscribe((r) => {
        // Throws before layout exists on initial pending, works after layout mounts
        document.getElementById('bar').dataset.loading = String(Boolean(r.pending));
      });
      app.subscribe((r) => {
        seen.push(`sub2:${r.page?.route?.name ?? 'none'}`);
        return false;
      });
      app.subscribe((r) => {
        seen.push(`sub3:${r.page?.route?.name ?? 'none'}`);
      });

      await app.start();
      await app.navigate('a').finished;

      assert(window.__alive === true, 'no full reload');
      eq(document.getElementById('v')?.textContent, 'a', 'page a stands');
      eq(document.getElementById('bar')?.dataset.loading, 'false', 'bar updated once mounted');
      assert(seen.includes('sub3:a'), 'listener after false-returning listener heard a');
      assert(errors.includes('onchange-boom'), 'onChange error sent to onError');
      assert(errors.includes('onrender-boom:a'), 'async onRender error sent to onError');
      app.stop();
    },
  },

  {
    name: 'overtaken async onRender does not overwrite announcer or restoreScroll for the stale page',
    async fn() {
      let releaseSlow;
      let enteredSlow;
      const slowGate = new Promise((r) => {
        releaseSlow = r;
      });
      const slowEntered = new Promise((r) => {
        enteredSlow = r;
      });
      let holdHome = false;

      const app = router({
        mount: '#app',
        attachGlobal: null,
        restoreScroll: '#pane',
        onRender: async (page) => {
          if (page.route?.name === 'home' && holdHome) {
            enteredSlow();
            await slowGate;
          }
        },
        layout: () =>
          '<div id="pane" style="height:50px;overflow:auto"><div style="height:400px"><slot></slot></div></div>',
        index: { name: 'home', title: 'Home Title', path: '/', view: () => '<p id="v">home</p>' },
        routes: {
          mid: { title: 'Mid Title', path: '/mid', view: () => '<p id="v">mid</p>' },
          fast: { title: 'Fast Title', path: '/fast', view: () => '<p id="v">fast</p>' },
        },
      });
      await app.start();
      document.getElementById('pane').scrollTop = 180;
      await app.navigate('mid').finished;
      document.getElementById('pane').scrollTop = 0;

      holdHome = true;
      const backNav = app.back();
      await slowEntered;
      await app.navigate('fast').finished;
      document.getElementById('pane').scrollTop = 42;

      releaseSlow();
      await backNav.finished.catch(() => {});
      await sleep(30);

      eq(document.getElementById('v')?.textContent, 'fast', 'fast page stands');
      eq(document.querySelector('[data-router-announcer]')?.textContent, 'Fast Title', 'announcer stayed Fast Title');
      eq(Math.round(document.getElementById('pane').scrollTop), 42, 'scroll stayed at 42');
      app.stop();
    },
  },

  {
    name: 'Stop and overtaken slow page never paint stale loading, page, or error (including inert event.signal)',
    async fn() {
      // Simulate Safari 26.2/26.3 inert event.signal (WebKit 301883): signal never aborts on overtake or Stop
      const realAdd = EventTarget.prototype.addEventListener;
      EventTarget.prototype.addEventListener = function(type, listener, options) {
        if (this === globalThis.navigation && type === 'navigate' && typeof listener === 'function') {
          return realAdd.call(
            this,
            type,
            (event) => {
              const inert = new AbortController().signal;
              const wrapped = new Proxy(event, {
                get(target, prop) {
                  if (prop === 'signal') {
                    return inert;
                  }
                  const val = Reflect.get(target, prop, target);
                  return typeof val === 'function' ? val.bind(target) : val;
                },
              });
              return listener.call(this, wrapped);
            },
            options,
          );
        }
        return realAdd.call(this, type, listener, options);
      };

      try {
        let releaseSlow;
        let rejectSlow;
        const renders = [];
        const app = router({
          mount: '#app',
          attachGlobal: null,
          holdCommit: 0,
          loadingDelay: 20,
          loadingMin: 0,
          onRender: (page) => renders.push(`${page.route?.name}:${page.status}`),
          statusViews: {
            loading: () => '<p id="v">loading</p>',
            error: () => '<p id="v">error</p>',
          },
          index: { name: 'home', path: '/', view: () => '<p id="v">home</p>' },
          routes: {
            slow: {
              path: '/slow',
              data: () =>
                new Promise((resolve, reject) => {
                  releaseSlow = () => resolve({ ok: true });
                  rejectSlow = () => reject(new Error('late-fail'));
                }),
              view: () => '<p id="v">slow</p>',
            },
            fast: { path: '/fast', view: () => '<p id="v">fast</p>' },
          },
        });
        await app.start();

        // 1. Overtake while loading view shows -> late resolve must NOT overwrite /fast
        const nav1 = app.navigate('slow');
        await sleep(50);
        eq(document.getElementById('v')?.textContent, 'loading', 'loading shown');
        await app.navigate('fast').finished;
        eq(document.getElementById('v')?.textContent, 'fast', 'fast shown');
        releaseSlow();
        await nav1.finished.catch(() => {});
        await sleep(50);
        eq(document.getElementById('v')?.textContent, 'fast', 'stale slow did not overwrite fast');
        assert(!renders.includes('slow:ok'), 'slow:ok never rendered');

        // 2. window.stop() during slow load -> standing page comes back and late rejection does not paint error
        const nav2 = app.navigate('slow');
        await sleep(50);
        eq(document.getElementById('v')?.textContent, 'loading', 'loading shown before stop');
        window.stop();
        await nav2.finished.catch(() => {});
        await sleep(50);
        eq(document.getElementById('v')?.textContent, 'fast', 'standing page restored after Stop');
        rejectSlow();
        await sleep(50);
        eq(document.getElementById('v')?.textContent, 'fast', 'late rejection did not paint error');
        app.stop();
      }
      finally {
        EventTarget.prototype.addEventListener = realAdd;
      }
    },
  },

  {
    name: 'precommit redirect and signInRoute under signals preserve event.signal and stay SPA',
    async fn() {
      const { signal, SignalRouter } = createSignalRuntime();
      const userSig = signal(null);
      window.__spaMarker = 1;

      const app = new SignalRouter({
        mount: '#app',
        attachGlobal: null,
        signInRoute: 'signIn',
        identity: () => userSig.get(),
        index: { name: 'home', path: '/', view: () => '<p id="v">home</p>' },
        routes: {
          old: { path: '/old', redirect: 'target' },
          dyn: { path: '/dyn', redirect: () => 'target' },
          target: { path: '/target', view: () => '<p id="v">target</p>' },
          settings: {
            path: '/settings',
            permission: ({ user }) => Boolean(user),
            view: () => '<p id="v">settings</p>',
          },
          signIn: {
            path: '/sign-in',
            view: ({ query }) => `<p id="v">sign-in:${query.returnTo ?? 'none'}</p>`,
          },
        },
      });
      await app.start();

      const settle = async () => {
        await sleep(30);
        for (let i = 0; i < 40 && app.pending; i++) {
          await sleep(25);
        }
        await sleep(30);
      };

      // Static redirect
      await app.navigate('old').finished.catch(() => {});
      await settle();
      eq(
        [window.__spaMarker, location.pathname, document.getElementById('v')?.textContent],
        [1, '/target', 'target'],
        'static redirect',
      );

      // Function redirect
      await app.navigate('dyn').finished.catch(() => {});
      await settle();
      eq(
        [window.__spaMarker, location.pathname, document.getElementById('v')?.textContent],
        [1, '/target', 'target'],
        'function redirect',
      );

      // Guard -> signInRoute with returnTo
      await app.navigate('settings').finished.catch(() => {});
      await settle();
      eq(
        [window.__spaMarker, location.pathname, document.getElementById('v')?.textContent],
        [1, '/sign-in', 'sign-in:/settings'],
        'signInRoute redirect with returnTo',
      );

      // Cross-origin returnTo is stripped
      await app.navigate('/sign-in?returnTo=https://evil.example/steal').finished;
      await settle();
      eq(document.getElementById('v')?.textContent, 'sign-in:none', 'cross-origin returnTo dropped');

      // Signing in reactively allows settings
      userSig.set({ name: 'Ada' });
      await app.navigate('settings').finished;
      await settle();
      eq(document.getElementById('v')?.textContent, 'settings', 'settings accessible after sign-in');
      app.stop();
    },
  },

  {
    name: 'page view, layout, and named slot stay in sync on undeclared query changes',
    async fn() {
      const app = router({
        mount: '#app',
        attachGlobal: null,
        routes: {
          list: {
            path: '/list',
            layout: ({ query }) =>
              `<div id="lay" data-tab="${
                query.tab ?? 'none'
              }"><aside><slot name="side"></slot></aside><main><slot></slot></main></div>`,
            slots: {
              side: ({ query }) => `<span id="slot-tab">${query.tab ?? 'none'}</span>`,
            },
            view: ({ query }) => `<span id="view-tab">${query.tab ?? 'none'}</span>`,
          },
        },
      });
      history.replaceState(null, '', '/list?tab=one');
      await app.start();
      eq(
        [
          document.getElementById('lay')?.dataset.tab,
          document.getElementById('slot-tab')?.textContent,
          document.getElementById('view-tab')?.textContent,
        ],
        ['one', 'one', 'one'],
        'initial query across layout, slot, and view',
      );

      await app.navigate('/list?tab=two').finished;
      eq(
        [
          document.getElementById('lay')?.dataset.tab,
          document.getElementById('slot-tab')?.textContent,
          document.getElementById('view-tab')?.textContent,
        ],
        ['two', 'two', 'two'],
        'updated undeclared query across layout, slot, and view',
      );
      app.stop();
    },
  },

  {
    name: 'title restores on stop()/start() restart, hot-reload overlap, and head plugin',
    async fn() {
      document.title = 'Doc';
      const app1 = router({
        mount: '#app',
        attachGlobal: null,
        formatTitle: (t) => (t ? `${t} | Site` : null),
        routes: {
          titled: { path: '/titled', title: 'Page A', view: () => '<p>a</p>' },
          bare: { path: '/bare', view: () => '<p>bare</p>' },
        },
      });
      history.replaceState(null, '', '/titled');
      await app1.start();
      eq(document.title, 'Page A | Site', 'head formatted title');

      app1.stop();
      eq(document.title, 'Doc', 'stop restored Doc');

      // Restart on bare page -> must stay Doc, not stale Page A
      history.replaceState(null, '', '/bare');
      await app1.start();
      eq(document.title, 'Doc', 'bare page after restart stays Doc');

      await app1.navigate('titled').finished;
      eq(document.title, 'Page A | Site', 'navigated to titled');

      // Hot-reload overlap: start app2 BEFORE stopping app1 -> app1.stop() must NOT clobber app2's title
      const app2 = router({
        mount: '#app',
        attachGlobal: null,
        routes: {
          titled: { path: '/titled', title: 'Page A (new)', view: () => '<p>new</p>' },
        },
      });
      await app2.start();
      eq(document.title, 'Page A (new)', 'app2 set its title');
      app1.stop();
      eq(document.title, 'Page A (new)', 'old app1.stop() left app2 title intact');
      app2.stop();
    },
  },

  {
    name: 'two update() calls in one tick merge both keys, preserve hash/push state, and delete undefined keys',
    async fn() {
      const app = router({
        mount: '#app',
        attachGlobal: null,
        index: { name: 'home', path: '/', view: () => '<p id="v">home</p>' },
        routes: {
          items: {
            path: '/items/:tab',
            params: { tab: 'all' },
            query: { sort: 'name', q: '' },
            view: ({ params, query }) => `<p id="v">${params.tab}|${query.sort}|${query.q}</p>`,
          },
        },
      });
      await app.start();
      const entriesBefore = navigation.entries().length;

      // Navigate with hash + state, then fire two update() calls synchronously in the same tick
      await app.navigate('items', { tab: 'open' }, { hash: 'top', state: { from: 'list' } }).finished;
      const entriesAfterNav = navigation.entries().length;
      assert(entriesAfterNav === entriesBefore + 1, 'initial navigate pushed an entry');

      update({ sort: 'recent' });
      await update({ q: 'ada' }).finished;

      eq(document.getElementById('v')?.textContent, 'open|recent|ada', 'both same-tick updates landed');
      eq(location.hash, '#top', 'hash preserved');
      eq(navigation.entries().length, entriesAfterNav, 'update() replaced instead of pushing');

      // Remove a key with undefined and move a path param
      await update({ tab: 'closed', q: undefined }).finished;
      eq(location.pathname, '/items/closed', 'path param moved');
      assert(!location.search.includes('q='), 'undefined removed q from query');
      eq(isActive('items', { tab: 'closed', sort: 'recent' }), true, 'isActive reflects updated state');
      eq(isCurrent('items', { tab: 'closed', sort: 'recent' }), true, 'isCurrent reflects updated state');
      app.stop();
    },
  },

  {
    name: 'slot cascade (default, override, null fallback, back restoration) works in light and shadow DOM',
    async fn() {
      for (const mode of ['light', 'shadow']) {
        history.replaceState(null, '', '/');
        document.getElementById('app').innerHTML = '';
        const makeLayout = () => {
          const host = document.createElement('div');
          host.id = 'shell';
          const root = mode === 'shadow' ? host.attachShadow({ mode: 'open' }) : host;
          root.innerHTML =
            '<aside><slot name="side"><span id="fb">fallback</span></slot></aside><main><slot></slot></main>';
          return host;
        };
        const readSide = () => {
          const host = document.getElementById('shell');
          if (mode === 'shadow') {
            const slot = host.shadowRoot.querySelector('slot[name="side"]');
            const assigned = slot.assignedElements();
            return assigned.length ? assigned[0].textContent : slot.textContent;
          }
          return host.querySelector('aside').textContent;
        };

        const app = router({
          mount: '#app',
          attachGlobal: null,
          layout: makeLayout,
          slots: { side: () => '<span id="s">root-side</span>' },
          index: { name: 'home', path: '/', view: () => '<p id="v">home</p>' },
          routes: {
            sub: {
              path: '/sub',
              slots: { side: () => '<span id="s">sub-side</span>' },
              index: { name: 'subHome', path: '/sub', view: () => '<p id="v">sub</p>' },
              routes: {
                cleared: { path: '/sub/clear', slots: { side: null }, view: () => '<p id="v">clear</p>' },
              },
            },
          },
        });
        await app.start();
        eq(readSide(), 'root-side', `${mode} root default slot`);

        await app.navigate('subHome').finished;
        eq(readSide(), 'sub-side', `${mode} section override`);

        await app.navigate('cleared').finished;
        eq(readSide(), 'fallback', `${mode} null clears to fallback`);

        await app.back().finished;
        eq(readSide(), 'sub-side', `${mode} back restores section override`);

        await app.back().finished;
        eq(readSide(), 'root-side', `${mode} back restores root default`);
        app.stop();
      }
    },
  },

  {
    name:
      'real link clicks intercept light and shadow nested spans and leave target="_blank" and rel="external" to browser',
    async fn() {
      const makeLayout = () => {
        const wrap = document.createElement('div');
        wrap.innerHTML = `
          <nav>
            <a id="lk-a" href="/a"><span id="lk-a-span">Go A</span></a>
            <a id="lk-blank" href="/a" target="_blank">Blank</a>
            <a id="lk-ext" href="/a" rel="external">External</a>
          </nav>
          <div id="shadow-nav"></div>
          <main><slot></slot></main>
        `;
        const shadowHost = wrap.querySelector('#shadow-nav');
        shadowHost.attachShadow({ mode: 'open' }).innerHTML =
          '<a id="sh-b" href="/b"><span id="sh-b-span">Go B</span></a>';
        return wrap;
      };

      const app = router({
        mount: '#app',
        attachGlobal: null,
        layout: makeLayout,
        index: { name: 'home', path: '/', view: () => '<p id="v">home</p>' },
        routes: {
          a: { path: '/a', view: () => '<p id="v">a</p>' },
          b: { path: '/b', view: () => '<p id="v">b</p>' },
        },
      });
      await app.start();
      window.__app = app;
      return { hostAction: 'linkClicks' };
    },
  },
];

window.__specs = specs;
window.__runSpec = async (name, opts) => {
  const spec = specs.find((item) => item.name === name);
  if (!spec) {
    throw new Error(`unknown spec: ${name}`);
  }
  return spec.fn(opts);
};
