import { getRouter, Router, View } from 'nav-router';
import { Component, createElement, memo, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';

// active react roots, and the views leaving during a batch. kept here so they stay off window.router
const rootViews = new Set();
let endedViews = null;

// the top view's component. its layout effect fires once the root's render is on screen
const Root = ({ view }) => {
  useLayoutEffect(() => view.shown());
  return createElement(Outlet, { view });
};

// one slot of a layout. it subscribes on its own, so a view replacing another re-renders the slot
// and not the layout around it
const Slot = ({ layout, name }) => {
  const views = useSyncExternalStore(layout.subscribe, () => layout.fills[name]);
  return views?.map((view) => createElement(Outlet, { key: view.id, view }));
};

// one view as a react component. it renders when its own view is told, or when a slot of its own
// starts or stops being filled, and not because the layout above it rendered
const Outlet = memo(({ view }) => {
  useSyncExternalStore(view.subscribe, view.getSnapshot);
  const props = { ...view.context };
  for (const name of view.filled) {
    props[name] = view.slots[name] ??= createElement(Slot, { layout: view, name });
  }
  return createElement(Boundary, { view }, view.ended ? null : createElement(view.view, props));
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
export class ReactView extends View {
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

  // in react a slot is a prop of the layout. the top view goes in the mount
  findSlot() {
    return this.findLayout() ?? super.findSlot();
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
      layout.fills[prop] = [...(layout.fills[prop] ?? []), this];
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
// the views that ended with it leave their slots after
export class ReactRouter extends Router {
  static View = ReactView;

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

// counts router changes, which tells useRouter when to read again
// subscribing counts too, to pick up what changed since the component rendered
let changes = 0;
const subscribe = (listener) => {
  changes++;
  return getRouter().subscribe(() => {
    changes++;
    listener();
  });
};

// the router's state, read in a component and kept current: useRouter((router) => router.pending).
// read runs once per change, so it may build a new object or list. a result equal to the last
// is returned as the last, so the component doesnt re-render
export const useRouter = (read) => {
  const last = useRef({});
  return useSyncExternalStore(subscribe, () => {
    const { current } = last;
    if (current.read !== read || current.changes !== changes) {
      const value = read(getRouter());
      last.current = { read, changes, value: isSame(value, current.value) ? current.value : value };
    }
    return last.current.value;
  });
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

export * from 'nav-router';
export const reactRouter = (options) => new ReactRouter(options);
export { reactRouter as router };
