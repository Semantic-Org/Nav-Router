import { ComponentView, getRouter, setRouter } from 'nav-router';
import { ReactiveRouter } from 'nav-router/reactive';
import { flushSync, mount, unmount, untrack } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';

import Outlet from './outlet.svelte';
import { after, bumpRouterTick, hydrators, places, shells } from './state.js';

// flushSync is synchronous and global, so active batch depth stays off window.router
let batchDepth = 0;

// a svelte 5 component. the top view mounts once in the target element, or inside a RouterView.
// a view inside a svelte layout mounts through the layout's children or named snippet prop, so
// layouts are plain svelte and setContext reaches every view below
export class SvelteView extends ComponentView {
  static place = 'element';

  // reactive so a layout's filled slots drop a failed view at once and show its fallback
  failed = $state.raw(false);
  fills = new SvelteMap();
  // every slot that has been filled so far, each of which the outlet hands the layout as a snippet
  names = $state.raw(['children']);
  // leaving views stay here for the first flush of a batch so their slot stays mounted while they
  // unmount inside the slot's own boundary, keeping cleanup throws from blanking the layout
  leaving = new SvelteMap();

  // a slot in svelte is a snippet prop of the layout. the top view goes in the RouterView, or in the mount without one
  findSlot() {
    const isTop = !this.parent && !this.slot;
    return (isTop ? places.get(this.router) : this.findLayout()) ?? super.findSlot();
  }

  // the live view currently filling a slot, or null while empty, failed, or a prior view is still leaving
  activeFill(name) {
    const inner = !this.leaving.has(name) && this.fills.get(name);
    return inner && !inner.failed ? inner : null;
  }

  create({ context }) {
    const { context: props, update } = this.router.liveContext(context);
    this.props = props;
    this.tell = update;
    const { slot = 'children', target } = this;
    if (target?.fills) {
      if (target.names && !target.names.includes(slot)) {
        target.names = [...target.names, slot];
      }
      target.fills.set(slot, this);
    }
    else {
      const hydrateRoot = hydrators.get(this.router);
      if (hydrateRoot) {
        // defer root hydration until the batch finishes filling layouts, child routes, and named slots
        after.push(() => {
          if (!this.destroyed) {
            hydrateRoot(this, target);
          }
        });
      }
      else {
        // core's own hydrate() keeps the server's html, and mount() would add a second page to it
        if (this.router.hydrating?.dom) {
          target.replaceChildren();
        }
        this.app = mount(Outlet, { target, props: { view: this } });
      }
    }
  }

  update(context) {
    this.tell(context);
  }

  // a leaving view that throws in cleanup escapes its own destroying boundary into its slot's
  // boundary: report it against the leaving view and queue a reset so the next view still renders
  handleSlotError(name, error, reset) {
    (this.leaving.get(name) ?? this.fills.get(name) ?? this).fail(error);
    after.push(reset);
  }

  destroy() {
    const { target } = this;
    const name = this.slot ?? 'children';
    if (!target?.fills) {
      if (this.app) {
        const app = this.app;
        this.app = null;
        unmount(app).catch((error) => this.fail(error));
      }
      super.destroy();
    }
    else if (target.fills.get(name) === this) {
      target.fills.delete(name);
      if (batchDepth > 0) {
        target.leaving.set(name, this);
        after.push(() => target.leaving.delete(name));
      }
    }
  }
}

// ReactiveRouter on svelte 5 runes
export class SvelteRouter extends ReactiveRouter {
  static View = SvelteView;

  // the helpers read the first router made until one starts or its RouterView is taken away
  constructor(options) {
    super(options);
    const current = getRouter();
    if (!current || places.get(current) === null) {
      setRouter(this);
      // deferred so creating a router inside $derived() never triggers state_unsafe_mutation
      queueMicrotask(bumpRouterTick);
    }
  }

  start(options) {
    const running = super.start(options);
    bumpRouterTick();
    return running;
  }

  // unmounts a shell owned by hydrate({ shell }), and lets a header beside a RouterView keep using helpers
  stop() {
    const shellApp = shells.get(this);
    if (shellApp) {
      shells.delete(this);
      places.set(this, null);
      unmount(shellApp).catch((error) => this.onError(error));
    }
    super.stop();
    if (!shellApp && places.get(this)) {
      setRouter(getRouter() ?? this);
    }
    bumpRouterTick();
  }

  // $state.raw, so a value is held as given and never wrapped in a proxy
  // equals decides the write and reads untracked, so a reaction that writes a signal doesnt depend on it
  createSignal(initialValue, { equals }) {
    let value = $state.raw(initialValue);
    return {
      get: () => value,
      set: (next) => {
        if (!untrack(() => equals(value, next))) {
          value = next;
        }
      },
      peek: () => untrack(() => value),
    };
  }

  // a pre effect runs at once where it is created, and ReactiveRouter reads that first run's result
  // later runs wait for svelte's next flush
  createReaction(fn) {
    let first = true;
    return $effect.root(() => {
      $effect.pre(() => {
        const isFirst = first;
        first = false;
        fn(isFirst);
      });
    });
  }

  untrack(fn) {
    return untrack(fn);
  }

  // commits the page synchronously as a batch ends, so every reader has rendered before onRender,
  // scroll restore and focus. leaving views and queued boundary resets finish in a second
  // synchronous flush inside the outermost batch, each isolated so one error never drops the rest
  batch(fn) {
    batchDepth++;
    let ran = false;
    let result;
    try {
      flushSync(() => {
        ran = true;
        result = fn();
      });
      // svelte's server entry ships flushSync as a no-op, leaving views unmounted in Vitest without the browser condition
      if (!ran) {
        throw new Error(
          "@nav-router/svelte: Svelte loaded its server build. Set resolve.conditions: ['browser'] in Vitest.",
        );
      }
      return result;
    }
    finally {
      if (--batchDepth === 0 && after.length) {
        const tasks = after.splice(0);
        flushSync(() => {
          for (const task of tasks) {
            try {
              task();
            }
            catch (error) {
              this.onError(error);
            }
          }
        });
      }
    }
  }

  // SvelteMap as the per-key store. the default store creates a signal at a key's first read, and
  // svelte leaves state created inside a reaction out of its dependencies, so the first view to
  // read a key would never update
  createStore(initialValue = {}) {
    const cells = new SvelteMap(Object.entries(initialValue));
    const peek = (key) => untrack(() => cells.get(key));
    return {
      get: (key) => cells.get(key),
      set: (key, value) => {
        if (this.config.dataChanged(peek(key), value)) {
          cells.set(key, value);
        }
      },
      peek,
    };
  }
}

export * from 'nav-router';
export { default as NavLink } from './nav-link.svelte';
export { default as RouterView } from './router-view.svelte';
export const svelteRouter = (options) => new SvelteRouter(options);
export { svelteRouter as createRouter, svelteRouter as router };
