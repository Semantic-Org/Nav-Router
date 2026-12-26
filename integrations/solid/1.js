import { ComponentView, getRouter, setRouter } from 'nav-router';
import { navLinkProps } from 'nav-router/internal/nav-link';
import { ReactiveRouter } from 'nav-router/reactive';
import {
  $PROXY,
  batch,
  catchError,
  createComponent,
  createComputed,
  createMemo,
  createRoot,
  createSignal,
  mergeProps,
  onCleanup,
  onMount,
  splitProps,
  untrack,
} from 'solid-js';
import { insert, isServer, spread, ssrElement } from 'solid-js/web';
// solid's server build has no getNextElement() before 1.9, and a name that isn't there stops the import in node
import * as web from 'solid-js/web';

import { places, shells } from './1/places.js';

// core's getRouter() tells nobody when it answers with another router, so a NavLink beside a RouterView reads this too
const [changes, setChanges] = createSignal(0);
const countChange = () => setChanges((count) => count + 1);

// an onError that throws goes to the window, since solid drops the rest of an update when something in it
// throws, and what was waiting may never run again
const report = (fn) => {
  try {
    fn();
  }
  catch (error) {
    reportError(error);
  }
};

// a solid component. its props are the router's reactive context, so it updates only for the keys it read,
// plus a layout's slots: the view below it as children, and each named slot under its name
export class SolidView extends ComponentView {
  slots = {};

  // a signal holding the view that fills a slot of this layout
  getSlot(name = 'children') {
    return this.slots[name] ??= this.router.createSignal(null, { equals: Object.is });
  }

  // the top view goes in the RouterView, or in the mount without one
  findSlot() {
    const { parent, router, slot } = this;
    return (parent || slot ? this.findLayout()?.getSlot(slot) : places.get(router)) ?? super.findSlot();
  }

  create({ context, target, anchor }) {
    const { context: live, update } = this.router.liveContext(context);
    this.props = new Proxy(live, {
      // any other name a layout reads is a slot, children or a named one, filled or not
      get: (props, key) => {
        if (key in props || typeof key === 'symbol') {
          return props[key];
        }
        return this.getSlot(key).get()?.render() ?? this.noteSlot(key);
      },
      // solid's mergeProps() and splitProps() copy the props of an object without $PROXY, and would miss a slot
      has: (props, key) => key === $PROXY || key in props,
    });
    this.tell = update;
    // `mount: false` and no RouterView: the router is asked for its state alone
    if (target === this.router) {
      return;
    }
    if (!target.nodeType) {
      this.fill(target);
      return;
    }
    // no owner, since an effect of a view that is leaving can be what brought this one
    const open = () =>
      createRoot((end) => {
        this.end = end;
        insert(target, () => this.render(), anchor, this.nodes);
      }, null);
    const { hydrating } = this.router;
    // a server's html is taken over at the end of the batch, once every view is in its slot. html that solid
    // can't take over is replaced: core's hydrate() was called, or the page was compiled without ssr
    if (!this.parent && hydrating?.dom && hydrating.takeOver && hydrating.hasKeys(target)) {
      Object.assign(hydrating, { open, target });
    }
    else {
      open();
    }
  }

  fill(slot) {
    this.filled = slot;
    slot.set(this);
  }

  update(context) {
    this.tell(context);
  }

  destroy() {
    const { end, filled } = this;
    this.end = this.filled = null;
    filled?.set(null);
    if (end) {
      end();
      super.destroy();
    }
  }

  // called where the layout reads the slot, so the view gets the layout's context
  // it has a root of its own, so a cleanup of its that throws does not stop the update that ends it
  render() {
    let end;
    onCleanup(() => this.router.attempt(end, this.context));
    return createRoot((dispose) => {
      end = dispose;
      return catchError(() => createComponent(this.view, this.props), (error) => {
        this.destroy();
        report(() => this.fail(error));
      });
    });
  }
}

// ReactiveRouter on solid's signals and computeds
export class SolidRouter extends ReactiveRouter {
  static View = SolidView;

  // the helpers read this router before it starts, for a header that renders beside its RouterView
  constructor(options) {
    super(options);
    const current = getRouter();
    if (!current || places.get(current) === null) {
      setRouter(this);
      this.attempt(countChange);
    }
  }

  // solid's server build keeps no signal going, so a test under plain node would wait or fail without a word
  // renderPage() has made a place for the page by now
  async start(options) {
    if (isServer && !places.get(this)) {
      throw new Error(
        "start: this is Solid's server build. In a test, run node with `--conditions=browser`. On a server, call renderPage() from '@nav-router/solid/1/server'",
      );
    }
    const started = super.start(options);
    this.attempt(countChange);
    return started;
  }

  // solid runs effects at the write, so one of the app's that throws would stop the router midway
  // a thunk to the setter, so a function value is stored and not called
  createSignal(initialValue, { equals }) {
    const [get, set] = createSignal(initialValue, { equals });
    return { get, set: (value) => this.attempt(() => set(() => value)), peek: () => untrack(get) };
  }

  // no owner, so a component around it neither suspends for it nor catches what the navigation has to know
  createReaction(fn) {
    let isFirst = true;
    return createRoot((end) => {
      createComputed(() => {
        const first = isFirst;
        isFirst = false;
        fn(first);
      });
      return end;
    }, null);
  }

  untrack(fn) {
    return untrack(fn);
  }

  // fn's own error waits until the update is over. one of the app's effects throwing goes to onError,
  // and the navigation goes on
  batch(fn) {
    let result;
    let failure;
    this.attempt(() =>
      batch(() => {
        try {
          result = fn();
        }
        catch (error) {
          failure = { error };
        }
      })
    );
    if (failure) {
      throw failure.error;
    }
    this.hydrating?.takeOver?.();
    return result;
  }

  // a RouterView may still be up, and a header beside it goes on using the helpers
  stop() {
    super.stop();
    const end = shells.get(this);
    if (end) {
      // first, so a RouterView that goes with its shell has no router left to stop
      shells.delete(this);
      places.set(this, null);
      this.attempt(end);
    }
    if (places.get(this)) {
      setRouter(getRouter() ?? this);
    }
    this.attempt(countChange);
  }

  attempt(fn, context) {
    try {
      fn();
    }
    catch (error) {
      report(() => this.onError(error, context));
    }
  }
}

// stops the router of a RouterView that is taken away, unless its page has moved to another. a shell around it
// stays, and may show it again
const leave = (router, place) => {
  if (places.get(router) === place) {
    const end = shells.get(router);
    shells.delete(router);
    try {
      router.stop();
    }
    finally {
      places.set(router, null);
      shells.set(router, end);
    }
  }
};

// what a RouterView shows. it starts the router before the app's own onMount, so one that navigates finds it
// started, and stops it as it is taken away
const showPages = (router) => {
  const { attached } = router.navigator;
  const shown = places.get(router);
  // hydrate() or renderPage() has started it, and its page waits here
  if (shown?.isWaiting && (attached || isServer)) {
    // a server may render it again, once what is around it has loaded
    shown.isWaiting = isServer;
    // a server's render ends before the router's page has been read
    if (!isServer) {
      onCleanup(() => queueMicrotask(() => leave(router, shown)));
    }
    // solid doesn't compare text with the html it takes over, so what the server drew of another page, or of this
    // one before a click or for somebody else, is dropped first
    const isSame = shown.page === router.page && shown.user === router.user;
    const isDrawn = router.createSignal(isSame, { equals: Object.is });
    if (!isSame) {
      onMount(() => isDrawn.set(true));
    }
    return createMemo(() => (isDrawn.get() ? shown.get()?.render() : null));
  }

  if (attached && !shown) {
    throw new Error(
      'RouterView: it starts the router itself, so remove the call to start(), or give hydrate() your shell',
    );
  }
  const place = router.createSignal(null, { equals: Object.is });
  places.set(router, place);
  // a moment later, since another RouterView may be about to show it, as when one shell takes the place of another
  onCleanup(() => queueMicrotask(() => leave(router, place)));
  if (attached) {
    // the same router in another RouterView: its page moves here
    const view = shown.peek();
    shown.set(null);
    view?.fill(place);
  }
  else if (!isServer) {
    router.start();
  }
  return createMemo(() => place.get()?.render());
};

// the router's pages inside a solid app of your own: <RouterView router={app} />
// they are part of that app, so its context reaches every view
export const RouterView = (props) =>
  createMemo(() => {
    const { router } = props;
    if (!router) {
      throw new Error(
        'RouterView: pass it your router, as in `<RouterView router={app} />`. In a layout, write `{props.children}`',
      );
    }
    return untrack(() => showPages(router));
  });

// a link that says where you are: aria-current is 'page' on its own page and 'true' on the pages inside it. it reads
// the router href() reads, and what the app wrote on it wins
// the element is made as solid's compiler makes `<a {...props} />`, since <Dynamic> is 2 kB more
export const NavLink = (props) => {
  const [target, rest] = splitProps(props, ['to', 'args']);
  const link = () => {
    changes();
    return navLinkProps(getRouter(), target.to, target.args, rest);
  };
  const own = {
    get href() {
      return link().href;
    },
    get 'aria-current'() {
      return link()['aria-current'];
    },
  };
  const attributes = mergeProps(own, rest);
  if (isServer) {
    return ssrElement('a', attributes, undefined, true);
  }
  const element = web.getNextElement(() => document.createElement('a'));
  spread(element, attributes);
  web.runHydrationEvents();
  return element;
};

export * from 'nav-router';
export const solidRouter = (options) => new SolidRouter(options);
export { solidRouter as createRouter, solidRouter as router };
