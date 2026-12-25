import { getRouter, setRouter, View } from 'nav-router';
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
  onCleanup,
  untrack,
} from 'solid-js';
import { insert } from 'solid-js/web';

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

// the slot of each router's top view while a RouterView shows it, or null once that was taken away. a router
// that never had one shows its pages at its mount
const places = new WeakMap();

// a solid component. its props are the router's reactive context, so it updates only for the keys it read,
// plus a layout's slots: the view below it as children, and each named slot under its name
export class SolidView extends View {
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
      get: (props, key) => (key in props || typeof key === 'symbol' ? props[key] : this.getSlot(key).get()?.render()),
      // solid's mergeProps() and splitProps() copy the props of an object without $PROXY, and would miss a slot
      has: (props, key) => key === $PROXY || key in props,
    });
    this.tell = update;
    if (!target.nodeType) {
      this.fill(target);
      return;
    }
    // no owner, since an effect of a view that is leaving can be what brought this one
    createRoot((end) => {
      this.end = end;
      insert(target, () => this.render(), anchor);
    }, null);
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
    }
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
    return result;
  }

  // a RouterView may still be up, and a header beside it goes on using the helpers
  stop() {
    super.stop();
    if (places.get(this)) {
      setRouter(getRouter() ?? this);
    }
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

// stops the router of a RouterView that is taken away, unless its page has moved to another
const leave = (router, place) => {
  if (places.get(router) === place) {
    router.stop();
    places.set(router, null);
  }
};

// what a RouterView shows. it starts the router before the app's own onMount, so one that navigates finds it
// started, and stops it as it is taken away
const showPages = (router) => {
  const { attached } = router.navigator;
  const shown = places.get(router);
  if (attached && !shown) {
    throw new Error('RouterView: it starts the router itself, so remove the call to start()');
  }
  const place = router.createSignal(null, { equals: Object.is });
  places.set(router, place);
  onCleanup(() => leave(router, place));
  if (attached) {
    // the same router in another RouterView: its page moves here
    const view = shown.peek();
    shown.set(null);
    view?.fill(place);
  }
  else {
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

export * from 'nav-router';
export const solidRouter = (options) => new SolidRouter(options);
export { solidRouter as createRouter, solidRouter as router };
