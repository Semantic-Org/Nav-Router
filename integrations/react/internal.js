// what index.js, hydrate.js and server.js share. an app imports none of this by itself
import { ComponentView, getRouter, Router, setRouter } from 'nav-router';
import { navLinkProps } from 'nav-router/internal/nav-link';
import {
  Component,
  createContext,
  createElement,
  forwardRef,
  memo,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { jsx } from 'react/jsx-runtime';

// active react roots, and the views leaving during a batch. kept here so they stay off window.router
export const rootViews = new Set();
let endedViews = null;

// the react root of an app that hydrate() mounted around its RouterView, which leaves with the router
export const shells = new WeakMap();

// what the view around a component was given, for useView and useRouter
const Scope = createContext(null);

// react 18 warns about a layout effect on a server
const useScreenEffect = globalThis.document ? useLayoutEffect : useEffect;

// set by server.js, which has to know which views began to render and which came to their end
export const rendering = { begin: null, End: null };

// what a router's top view goes in while a RouterView shows it, in an app that has its own react root,
// or while a page a server rendered is taken over. null once the RouterView was taken away
export const places = new WeakMap();

// the top view's component. its layout effect fires once the root's render is on screen
export const Root = ({ view }) => {
  useScreenEffect(() => view.shown());
  return createElement(Outlet, { view });
};

// one slot of a layout. it subscribes on its own, so a view replacing another re-renders the slot
// and not the layout around it
const Slot = ({ layout, name }) => {
  const getViews = () => layout.fills[name];
  const views = useSyncExternalStore(layout.subscribe, getViews, getViews);
  return views?.map((view) => createElement(Outlet, { key: view.id, view }));
};

// one view as a react component. it renders when its own view is told, or when a slot of its own
// starts or stops being filled, and not because the layout above it rendered
const Outlet = memo(({ view }) => {
  useSyncExternalStore(view.subscribe, view.getSnapshot, view.getSnapshot);
  rendering.begin?.(view);
  const props = { ...view.context };
  for (const name of view.filled) {
    props[name] = view.slots[name] ??= createElement(Slot, { layout: view, name });
  }
  const { End } = rendering;
  const noted = new Proxy(props, { get: (props, name) => (name in props ? props[name] : view.noteSlot(name)) });
  // jsx() hands props on as they are, so a layout's read of an empty slot reaches the view. react 18 copies them, and
  // gets them put back
  const element = jsx(view.view, noted);
  // null in a browser. the two have to have as many children, or the ids from useId would differ
  return createElement(
    Boundary,
    { view },
    view.ended
      ? null
      : createElement(
        Scope.Provider,
        { value: view.context ?? null },
        element.props === noted ? element : { ...element, props: noted },
      ),
    End ? createElement(End, { view }) : null,
  );
});

// catches a view that throws while rendering, reports it to view.fail() and renders nothing
// the layouts around it stay, where react alone would unmount the whole root
class Boundary extends Component {
  state = {};

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    this.props.view.fail(error);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

// a react component. the top view has a root in the mount. a view inside a react layout has none:
// its layout renders it, as children, or as the prop named for its slot, so a layout is plain react,
// ({ children, sidebar }) => ..., and what a layout provides reaches the views inside it
export class ReactView extends ComponentView {
  static place = 'element';
  static count = 0;

  // a key per view, so two routes that share a component dont share its state
  id = ReactView.count++;

  // the views in each slot by name, and the element passed to the layout for each
  fills = {};
  slots = {};

  // the promises waiting for this view's root to be on screen
  waiting = [];

  // what this view's component renders from: how many times it was told, and which slots are filled
  version = 0;
  listeners = new Set();
  subscribe = (listener) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };
  getSnapshot = () => `${this.version} ${this.filled}`;

  changed() {
    for (const listener of this.listeners) {
      listener();
    }
  }

  // in react a slot is a prop of the layout. the top view goes in the RouterView, or in the mount without one
  findSlot() {
    const isTop = !this.parent && !this.slot;
    return (isTop ? places.get(this.router) : this.findLayout()) ?? super.findSlot();
  }

  // the layout this view is rendered by, when it has one
  get layout() {
    return this.target instanceof ReactView ? this.target : null;
  }

  get prop() {
    return this.slot ?? 'children';
  }

  create({ context }) {
    const { layout, prop } = this;
    this.context = context;
    if (layout) {
      // a view that ended when the router stopped was in no batch, so it leaves the slot here
      const views = (layout.fills[prop] ?? []).filter((view) => !view.ended || endedViews?.includes(view));
      layout.fills[prop] = [...views, this];
      layout.changed();
    }
    else {
      // an error thrown while the root unmounts has no boundary left to catch it
      this.root = createRoot(this.target, { onUncaughtError: (error) => this.fail(error) });
      rootViews.add(this);
    }
  }

  // resolves once the root is on screen. called at every batch
  // a page that suspends outside any <Suspense> holds the root back until it is ready
  render() {
    this.root.render(createElement(Root, { view: this }));
    return new Promise((resolve) => this.waiting.push(resolve));
  }

  shown() {
    this.waiting.splice(0).forEach((resolve) => resolve());
  }

  update(context) {
    this.context = context;
    this.version++;
    this.changed();
  }

  // slots with a view in them. one whose view failed is left out, so its fallback shows
  get filled() {
    return Object.keys(this.fills).filter((name) => this.fills[name].some((view) => !view.failed)).sort();
  }

  fail(error) {
    if (!this.failed) {
      super.fail(error);
      this.layout?.changed();
    }
  }

  // a view in a layout renders null first and leaves its slot after the page commits
  // removed at once, its boundary goes with it, so a cleanup that throws would reach the layout's
  // boundary and take the whole layout down
  destroy() {
    if (this.layout) {
      this.ended = true;
      this.version++;
      this.changed();
      endedViews?.push(this);
    }
    else {
      // an error from a cleanup goes to onUncaughtError in react 19. react 18 throws it from unmount
      try {
        this.root?.unmount();
      }
      catch (error) {
        this.fail(error);
      }
      this.root = null;
      rootViews.delete(this);
      this.shown();
      super.destroy();
    }
  }

  leaveSlot() {
    const { layout, prop } = this;
    layout.fills[prop] = layout.fills[prop].filter((view) => view !== this);
    layout.changed();
  }
}

// commits a page in one flushSync however many views changed, and waits until it is on screen
// the views that ended with it leave their slots after. without flushSync a page with no layout
// would leave the screen before the next one is drawn, and a test's act() would wait for a commit
// that waits for act()
export class ReactRouter extends Router {
  static View = ReactView;

  // the helpers read this router before it starts, for a header that renders beside its RouterView
  constructor(options) {
    super(options);
    const current = getRouter();
    if (!current || places.get(current) === null) {
      setRouter(this);
    }
  }

  // a component in a page of this router reads it, also when the helpers read another
  notify() {
    super.notify();
    notifyReaders();
  }

  stop() {
    super.stop();
    const place = places.get(this);
    const shell = shells.get(this);
    if (shell) {
      shells.delete(this);
      places.delete(this);
      rootViews.delete(place);
      shell.unmount();
      return;
    }
    // a header beside a RouterView is still there, so the helpers go on reading the router it had
    if (place?.root && !place.root.unmount) {
      setRouter(getRouter() ?? this);
      notifyReaders();
    }
    // hydrate() made the root, or a server or hydrate() had yet to show the place
    else if (place) {
      places.delete(this);
      place.destroy();
    }
  }

  // a navigation that is overtaken while its loading view is up gives the standing page back, and the
  // browser reports it inside the call to navigate(). react can't flush if that call is in an effect
  // or a render, so the page goes back a microtask later, unless the router has stopped or moved on
  async commitPage(write, event) {
    const { page } = this;
    if (page && !event) {
      await null;
      if (this.page !== page) {
        return null;
      }
    }
    return super.commitPage(write, event);
  }

  // a layout and its slots stay while the pages below change, and are told of each, so their props are never
  // an earlier page's. react draws them again and leaves the views inside as they are
  settleRoutes(previous, page) {
    super.settleRoutes(previous, page);
    page.activeRoutes.forEach(({ route }) => {
      const { layout, page: renderedPage, slots } = route.rendered;
      if (
        renderedPage !== page
        || [layout, ...Object.values(slots)].some((view) => view && view.context.page !== page)
      ) {
        route.render(page);
      }
    });
  }

  async batch(fn) {
    const leaving = [];
    let onScreen;
    flushSync(() => {
      const previous = endedViews;
      endedViews = leaving;
      try {
        const rendering = fn();
        const renders = [...rootViews].filter((view) => view.router === this).map((view) => view.render());
        onScreen = Promise.all([rendering, ...renders]);
      }
      finally {
        endedViews = previous;
      }
    });
    await onScreen;
    if (leaving.length) {
      flushSync(() => leaving.forEach((view) => view.leaveSlot()));
    }
  }
}

// makes the place a router's top view goes in. it acts as a layout with nothing of its own
export const makePlace = (router) => {
  const place = new ReactView({ router, view: ({ children }) => children, placement: {} });
  places.set(router, place);
  return place;
};

// stops a router that a RouterView shows
const leavePlace = (router) => {
  const place = places.get(router);
  if (place) {
    // the app around the RouterView stays
    const shell = shells.get(router);
    shells.delete(router);
    router.stop();
    if (shell) {
      shells.set(router, shell);
    }
    places.set(router, null);
    rootViews.delete(place);
    // a page still suspended is waited for no longer
    place.shown();
  }
};

// the router's pages inside an app that has its own react root: <RouterView router={app} />
// it starts the router when it mounts and stops it when it is taken away. it renders the place the
// router's top view goes in, so the app's context reaches every view
export const RouterView = ({ router }) => {
  // a page made before this mounted, on a server or by hydrate(), is there from the first render
  const [content, render] = useState(() => {
    const place = places.get(router);
    return place && !place.root ? createElement(Root, { view: place }) : null;
  });
  const mounted = useRef(null);
  const isAway = useRef(false);
  const isPlace = () => places.get(router)?.root?.render === render;

  // a layout effect, so the router has started when an effect of the app's navigates
  useScreenEffect(() => {
    let place = places.get(router);
    // runs again when a <Suspense> above hid this and shows it again. one whose page moved on meanwhile stays empty
    if (isPlace() || (place && isAway.current)) {
      return;
    }
    if (place && !place.root) {
      place.root = { render, isAway };
      rootViews.add(place);
      return;
    }
    if (router.navigator.attached && (!place || place.root.unmount)) {
      throw new Error(
        'RouterView: it starts the router, so remove start(), or give hydrate() the app around it, as `shell`',
      );
    }
    // the RouterView that showed it went in the same moment, as when an app swaps its shell. the page moves here, and
    // nothing loads again
    if (place?.root.isAway?.current && router.navigator.attached) {
      place.root.render(null);
      place.root = { render, isAway };
      render(createElement(Root, { view: place }));
      return;
    }
    leavePlace(router);
    place = makePlace(router);
    place.root = { render, isAway };
    rootViews.add(place);
    router.start();
  }, [router]);

  // away is off the page, or hidden by a <Suspense> above
  useScreenEffect(() => {
    isAway.current = false;
    return () => {
      isAway.current = true;
    };
  }, []);

  // stops the router here and not in the effect above, whose cleanup also runs when a <Suspense> hides this
  // a microtask later, since StrictMode takes a component away and puts it back at once
  useEffect(() => {
    mounted.current = router;
    return () => {
      mounted.current = null;
      Promise.resolve().then(() => {
        if (mounted.current !== router && isPlace()) {
          leavePlace(router);
        }
      });
    };
  }, [router]);

  return content;
};

// the components that called useRouter. they hear whichever router the helpers read, so a header
// follows when its RouterView is given another. changes counts, which tells useRouter when to read again
const readers = new Set();
let changes = 0;
const notifyReaders = () => {
  changes++;
  for (const listener of readers) {
    listener();
  }
};

const subscribe = (listener) => {
  readers.add(listener);
  return () => readers.delete(listener);
};

// the router's state, read in a component and kept current: useRouter((router) => router.pending).
// read runs once per change, so it may build a new object or list. a result equal to the last
// is returned as the last, so the component doesnt re-render. inside a page it is that page's router, and
// beside one the router the helpers read
export const useRouter = (read) => {
  const last = useRef({});
  const router = useContext(Scope)?.router;
  const getSnapshot = () => {
    const { current } = last;
    if (current.read !== read || current.changes !== changes) {
      const value = read(router ?? getRouter());
      last.current = { read, changes, value: isSame(value, current.value) ? current.value : value };
    }
    return last.current.value;
  };
  // the second one is for an app whose html comes from a server, where no router has started
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
};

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

// whether a route is the one asked for, by its name or as itself. a dev server that runs a route's file again makes the
// route anew while the page still stands on the old one, so a route is known by its place in the tree
const isTarget = (route, target) =>
  route.name === target
  || (['id', 'path', 'isLeaf'].every((key) => route[key] === target?.[key])
    && route.ancestors.length === target.ancestors.length);

// what the page or the section around a component was given as its props: const { params } = useView('member')
// a route from a file of its own does for its name: useView(member)
export const useView = (target) => {
  const view = useContext(Scope);
  if (!view) {
    throw new Error('useView: this component is in no page. Beside one, read useRouter((router) => router.page)');
  }
  if (!view.activeRoutes.some(({ route }) => isTarget(route, target))) {
    throw new Error(`useView: '${target?.id ?? target}' is not a route this component is in`);
  }
  return view;
};

// a link that says when it leads to this page, or to a section this page is in:
// <NavLink to='member' args={{ id: 'ada' }}>. ref is a prop only from react 19 on
export const NavLink = /* @__PURE__ */ forwardRef(({ to, args, ...props }, ref) => {
  const link = useRouter((router) => navLinkProps(router, to, args, props));
  return createElement('a', { ...link, ...props, ref });
});

export const reactRouter = (options) => new ReactRouter(options);
