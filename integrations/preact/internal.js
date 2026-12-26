import { ComponentView, getRouter, Router, setRouter } from 'nav-router';
import { navLinkProps } from 'nav-router/internal/nav-link';
import { Component, h, options, render } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';

// shallow equality for plain objects and arrays. never deep, since data can be large or circular
const isSame = (value, other) => {
  const kind = value?.constructor;
  if (kind !== other?.constructor || (kind !== Object && kind !== Array)) {
    return Object.is(value, other);
  }
  const keys = Object.keys(value);
  return keys.length === Object.keys(other).length
    && keys.every((key) => key in other && Object.is(value[key], other[key]));
};

// preact queues setState for a microtask, which would render layouts, slots and useRouter readers
// after onRender and scroll restore. so debounceRendering is held until the outermost batch ends,
// and every queued update flushes synchronously inside it
let queued = null;
const hold = (process) => {
  queued = process;
};

// the components that called useRouter. they hear whichever router the helpers read, so a header
// follows when its RouterView is given another. changes counts, which tells useRouter when to read again
const readers = new Set();
let changes = 0;
export const notifyReaders = () => {
  changes++;
  for (const listener of readers) {
    listener();
  }
};

export const flush = (fn) => {
  if (options.debounceRendering === hold) {
    return fn();
  }
  const { debounceRendering } = options;
  options.debounceRendering = hold;
  try {
    return fn();
  }
  finally {
    try {
      while (queued) {
        const process = queued;
        queued = null;
        process();
      }
    }
    finally {
      options.debounceRendering = debounceRendering;
    }
  }
};

const take = (list) => {
  const last = list.at(-1);
  return last?.leaving.length ? take(last.leaving) : list.pop();
};

// runs after paint, once preact has run passive unmount cleanups
// a re-render inside flush would run pending effects early, so they wait for the real after-paint pass
const Clear = ({ done }) => {
  useEffect(() => {
    if (options.debounceRendering !== hold) {
      done();
    }
  });
  return null;
};

// tracks which view is currently rendering on a server, where preact has no error boundaries
export const last = { view: null };

// one slot of a layout. a view replacing another re-renders the slot and not the layout around it
// also catches a passive cleanup that throws in the view that just left
class Slot extends Component {
  componentDidMount() {
    this.stop = this.props.layout.subscribe(() => this.active() !== this.shown && this.setState({ _: 0 }));
  }
  componentWillUnmount() {
    this.stop?.();
    const { layout, name } = this.props;
    delete layout.slots[name];
    const leaving = this.leaving ?? this.shown;
    if (leaving) {
      layout.leaving.push(leaving);
      layout.changed();
    }
  }
  active() {
    const view = this.props.layout.fills[this.props.name];
    return view && !view.failed ? view : null;
  }
  componentDidCatch(error) {
    const { leaving } = this;
    if (leaving) {
      this.leaving = null;
      leaving.fail(error);
      this.setState({ _: 0 });
    }
  }
  render() {
    const fill = this.active();
    if (this.shown && this.shown !== fill) {
      this.leaving ??= this.shown;
    }
    this.shown = fill;
    return [
      this.leaving ? h(Clear, { done: () => (this.leaving = null) }) : null,
      fill ? h(Outlet, { key: fill.id, view: fill }) : null,
    ];
  }
}

class Body extends Component {
  shouldComponentUpdate(next) {
    return next.view !== this.props.view || next.snap !== this.props.snap;
  }
  render({ view }) {
    last.view = view;
    const props = view.props();
    for (const name of view.filled) {
      props[name] = view.slots[name] ??= h(Slot, { layout: view, name });
    }
    const child = h(view.view, null);
    // h() would copy the props, and a layout's read of an empty slot would not reach the view
    child.props = new Proxy(props, { get: (props, name) => (name in props ? props[name] : view.noteSlot(name)) });
    return child;
  }
}

// one view as a preact component, with its error boundary. re-renders when its own view updates or one
// of its slots starts or stops being filled, not when a view in a slot replaces another
export class Outlet extends Component {
  state = {};
  componentDidMount() {
    this.stop = this.props.view.subscribe(() => this.setState({ _: 0 }));
  }
  componentWillUnmount() {
    this.stop?.();
  }
  componentDidCatch(error) {
    const { view } = this.props;
    const leaving = take(view.leaving);
    if (leaving) {
      leaving.fail(error);
      this.setState({ _: 0 });
    }
    else {
      this.setState({ failed: true });
      view.fail(error);
    }
  }
  render({ view }, { failed }) {
    if (failed) {
      return null;
    }
    return [
      view.leaving.length
        ? h(Clear, {
          done: () => {
            view.leaving.length = 0;
            if (view.mount && !view.filled.length && roots.delete(view.mount)) {
              render(null, view.mount);
            }
          },
        })
        : null,
      h(Body, { view, snap: view.getSnapshot() }),
    ];
  }
}

export const roots = new WeakMap();
// what a router's top view goes in while a RouterView shows it, or null once that was taken away
export const places = new WeakMap();
// the mount target of a shell that hydrate() mounted, so router.stop() unmounts it
export const shells = new WeakMap();
export const passthrough = ({ children }) => children;
let count = 0;

// a view in a dom mount or dom slot gets a passthrough root there. a view inside a preact layout or a
// RouterView has none: its parent renders it as children or as the prop named for its slot
export class PreactView extends ComponentView {
  static place = 'element';

  static register(router) {
    const current = getRouter();
    if (!current || places.get(current) === null) {
      setRouter(router);
    }
  }

  static tell(router) {
    if (getRouter() === router) {
      notifyReaders();
    }
  }

  static stop(router, fn) {
    const shellTarget = shells.get(router);
    if (shellTarget !== undefined) {
      shells.delete(router);
      const place = places.get(router);
      if (place) {
        place.unmounting = true;
      }
      places.set(router, null);
      router.batch(() => {
        fn();
        if (shellTarget) {
          render(null, shellTarget);
        }
      });
      notifyReaders();
      return;
    }
    const place = places.get(router);
    const run = () => {
      fn();
      if (place) {
        setRouter(getRouter() ?? router);
        notifyReaders();
      }
    };
    place?.unmounting ? run() : router.batch(run);
  }

  id = count++;
  version = 0;
  context = {};
  fills = {};
  leaving = [];
  slots = {};
  listeners = new Set();

  subscribe = (listener) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  changed() {
    for (const listener of this.listeners) {
      listener();
    }
  }

  props() {
    return { ...this.context };
  }

  get filled() {
    return Object.keys(this.fills).filter((name) => !this.fills[name].failed).sort();
  }

  getSnapshot() {
    return `${this.version} ${this.filled}`;
  }

  // in preact a slot is a prop of the layout. the top view goes in the RouterView, or in the mount without one
  findSlot() {
    const isTop = !this.parent && !this.slot;
    return (isTop ? places.get(this.router) : this.findLayout()) ?? super.findSlot();
  }

  get inLayout() {
    return this.target instanceof PreactView;
  }

  get layout() {
    return this.inLayout ? this.target : roots.get(this.target);
  }

  get prop() {
    return this.inLayout ? (this.slot ?? 'children') : 'children';
  }

  create({ context }) {
    this.context = context;
    if (!this.inLayout && !roots.has(this.target)) {
      this.target.replaceChildren();
      const root = new PreactView({ router: this.router, view: passthrough, placement: {} });
      root.mount = this.target;
      roots.set(this.target, root);
      render(h(Outlet, { view: root }), this.target);
    }
    const { layout, prop } = this;
    layout.fills[prop] = this;
    layout.changed();
  }

  update(context) {
    this.context = context;
    this.version++;
    this.changed();
  }

  fail(error) {
    if (!this.failed) {
      super.fail(error);
      this.layout?.changed();
    }
  }

  destroy() {
    const { inLayout, layout, prop } = this;
    if (layout) {
      if (layout.fills[prop] === this) {
        delete layout.fills[prop];
      }
      if (!places.get(this.router)?.unmounting) {
        flush(() => layout.changed());
      }
    }
    if (!inLayout) {
      super.destroy();
    }
  }
}

export class PreactRouter extends Router {
  static View = PreactView;
  static flush = flush;

  // the helpers read this router before it starts, for a header that renders beside its RouterView
  constructor(options) {
    super(options);
    PreactView.register(this);
  }

  notify() {
    super.notify();
    PreactView.tell(this);
  }

  settleRoutes(previous, page) {
    super.settleRoutes(previous, page);
    for (const { route } of page.activeRoutes) {
      const { layout, page: renderedPage, slots } = route.rendered;
      if (
        renderedPage !== page
        || [layout, ...Object.values(slots)].some((view) => view && view.context.page !== page)
      ) {
        route.render(page);
      }
    }
  }

  stop() {
    PreactView.stop(this, () => super.stop());
  }

  batch(fn) {
    return flush(fn);
  }
}

// prepares a waiting place for a router before its RouterView renders, on a server or in hydrate()
export const makePlace = (router) => {
  const place = new PreactView({ router, view: passthrough, placement: {} });
  place.waiting = true;
  places.set(router, place);
  return place;
};

// stops a router that a RouterView shows
const leavePlace = (router, unmounting = false) => {
  const place = places.get(router);
  if (place) {
    place.unmounting = unmounting;
    // the app around the RouterView stays
    const shell = shells.get(router);
    shells.delete(router);
    router.stop();
    if (shell) {
      shells.set(router, shell);
    }
    places.set(router, null);
  }
};

// when an Outlet inside a RouterView unmounts (on router.stop() or RouterView removal), any passive
// useEffect cleanup runs after paint once the Outlet is gone. preact 10 keeps a component's hooks on
// vnode.__c.__H.__ (with __P marking passive effects and __c holding the cleanup), steady across 10.x;
// optional chaining degrades safely if a future Preact major changes those private fields. installed
// only when RouterView mounts so mount-only apps neither run nor bundle it
let hookedUnmount = false;
const hookUnmount = () => {
  if (hookedUnmount) {
    return;
  }
  hookedUnmount = true;
  const prevUnmount = options.unmount;
  options.unmount = (vnode) => {
    const hooks = vnode.__c?.__H?.__;
    if (hooks) {
      for (let parent = vnode.__; parent; parent = parent.__) {
        if (parent.__c instanceof Outlet) {
          if (!parent.__c.__P) {
            const { view } = parent.__c.props;
            for (const hook of hooks) {
              const clean = hook.__c;
              if (hook.__P && clean) {
                hook.__c = () => {
                  try {
                    clean();
                  }
                  catch (error) {
                    view.fail(error);
                  }
                };
              }
            }
          }
          break;
        }
      }
    }
    prevUnmount?.(vnode);
  };
};

let ViewHost;

// the router's pages inside an app that has its own preact root: <RouterView router={app} />
// it starts the router when it mounts and stops it when it is taken away. the router's top view goes
// in a place that acts as a layout with nothing of its own, so the app's context reaches every view
export const RouterView = (props) => {
  ViewHost ??= class extends Component {
    // preact leaves orphaned server nodes at the top of a root container, so keep only the dom nodes
    // that belong to preact's mounted root vnode tree (including headers or text beside RouterView)
    clearRoot() {
      const parent = this.marker?.parentNode;
      if (!parent?.__k) {
        return;
      }
      const owned = new Set();
      const walk = (vnode) => {
        if (!vnode) {
          return;
        }
        if (typeof vnode.type === 'function') {
          for (const child of vnode.__k ?? []) {
            walk(child);
          }
        }
        else if (vnode.__e) {
          owned.add(vnode.__e);
        }
      };
      walk(parent.__k);
      for (const node of [...parent.childNodes]) {
        if (!owned.has(node)) {
          node.remove();
        }
      }
    }

    attach(router) {
      let fresh = false;
      if (this.place.waiting) {
        this.place.waiting = false;
        fresh = 'served' in this.place && (this.place.served !== router.page || this.place.user !== router.user);
        delete this.place.served;
        delete this.place.user;
        if (router.navigator.attached) {
          hookUnmount();
          this.activeRouter = router;
          this.activePlace = this.place;
          notifyReaders();
          if (fresh) {
            this.clearRoot();
            flush(() => this.setState({ _: 0 }));
          }
          return;
        }
      }
      if (places.get(router) === this.place && router.navigator.attached) {
        return;
      }
      if (router.navigator.attached && !places.get(router)) {
        throw new Error(
          'RouterView: it starts the router itself, so remove the call to start(), or pass { shell } to hydrate()',
        );
      }
      hookUnmount();
      if (places.get(router) !== this.place) {
        leavePlace(router);
      }
      this.activeRouter = router;
      this.activePlace = this.place;
      places.set(router, this.place);
      router.start();
      notifyReaders();
      if (fresh) {
        this.clearRoot();
        flush(() => this.setState({ _: 0 }));
      }
    }

    detach(router, place, unmounting = false) {
      if (place && places.get(router) === place) {
        leavePlace(router, unmounting);
        // a header that is still there goes on using the helpers
        setRouter(getRouter() ?? router);
        notifyReaders();
      }
    }

    componentDidMount() {
      this.attach(this.props.router);
    }

    componentDidUpdate() {
      if (this.activeRouter !== this.props.router) {
        this.detach(this.activeRouter, this.activePlace);
        this.attach(this.props.router);
      }
    }

    componentWillUnmount() {
      this.detach(this.activeRouter, this.activePlace, true);
    }

    render({ router }) {
      if (!router || !(router instanceof Router)) {
        throw new Error(
          'RouterView: pass it your router, as in `<RouterView router={app} />`. In a layout, write `{children}`',
        );
      }
      if (this.forRouter !== router) {
        this.forRouter = router;
        const found = places.get(router);
        this.place = found?.waiting ? found : new PreactView({ router, view: passthrough, placement: {} });
      }
      if (
        this.place.waiting
        && 'served' in this.place
        && (this.place.served !== router.page || this.place.user !== router.user)
      ) {
        return h('router-view', { ref: (el) => (this.marker = el) });
      }
      return h(Outlet, { key: this.place.id, view: this.place });
    }
  };
  return h(ViewHost, props);
};

// read runs once per change, so it may build a new object or list. a result equal to the last
// is returned as the last, so the component doesnt re-render
export const useRouter = (read) => {
  const state = useRef({}).current;
  state.read = read;
  const [, update] = useState(0);
  const get = () => {
    const router = getRouter();
    // a reactive router moves without telling its readers, so there the render that a signal woke reads again
    if (router?.createReaction || state.router !== router || state.fn !== state.read || state.changes !== changes) {
      const next = state.read(router);
      state.value = isSame(next, state.value) ? state.value : next;
      state.router = router;
      state.fn = state.read;
      state.changes = changes;
    }
    return state.value;
  };
  state.shown = get();
  useLayoutEffect(() => {
    changes++;
    const check = () => {
      if (!Object.is(get(), state.shown)) {
        update((n) => n + 1);
      }
    };
    readers.add(check);
    check();
    return () => readers.delete(check);
  }, []);
  return state.shown;
};

// a link that says when it leads to this page, or to a section this page is in:
// <NavLink to='member' args={{ id: 'ada' }}>. preact 10 keeps ref on the vnode rather than props
export const NavLink = /* @__PURE__ */ (() => {
  const NavLink = ({ to, args, ...props }) => {
    const link = useRouter((router) => navLinkProps(router, to, args, props));
    return h('a', { ...link, ...props });
  };
  const prev = options.vnode;
  options.vnode = (vnode) => {
    if (vnode.type === NavLink && vnode.ref !== undefined) {
      vnode.props = { ...vnode.props, ref: vnode.ref };
      vnode.ref = undefined;
    }
    prev?.(vnode);
  };
  return NavLink;
})();

export const preactRouter = (options) => new PreactRouter(options);
