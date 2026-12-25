import { getRouter, Router, View } from 'nav-router';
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

const flush = (fn) => {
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

// one slot of a layout. a view replacing another re-renders the slot and not the layout around it
// also catches a passive cleanup that throws in the view that just left
class Slot extends Component {
  componentDidMount() {
    this.stop = this.props.layout.subscribe(() => this.active() !== this.shown && this.setState({}));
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
      this.setState({});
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
    const props = view.props();
    for (const name of view.filled) {
      props[name] = view.slots[name] ??= h(Slot, { layout: view, name });
    }
    const child = h(view.view, null);
    child.props = props;
    return child;
  }
}

// one view as a preact component, with its error boundary. re-renders when its own view updates or one
// of its slots starts or stops being filled, not when a view in a slot replaces another
class Outlet extends Component {
  state = {};
  componentDidMount() {
    this.stop = this.props.view.subscribe(() => this.setState({}));
  }
  componentWillUnmount() {
    this.stop?.();
  }
  componentDidCatch(error) {
    const { view } = this.props;
    const leaving = take(view.leaving);
    if (leaving) {
      leaving.fail(error);
      this.setState({});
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

const roots = new WeakMap();
const passthrough = ({ children }) => children;
let count = 0;

// a view in a dom mount or dom slot gets a passthrough root there. a view inside a preact layout has none:
// its layout renders it as children or as the prop named for its slot, i.e. ({ children, sidebar }) => ...
export class PreactView extends View {
  static place = 'element';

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

  findSlot() {
    return this.findLayout() ?? super.findSlot();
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
      inLayout ? layout.changed() : flush(() => layout.changed());
    }
    if (!inLayout) {
      super.destroy();
    }
  }
}

export class PreactRouter extends Router {
  static View = PreactView;
  static flush = flush;

  batch(fn) {
    return flush(fn);
  }
}

// counts router changes, which tells useRouter when to read again
// subscribing counts too, to pick up what changed between the component's render and its subscription
let changes = 0;

// read runs once per change, so it may build a new object or list. a result equal to the last
// is returned as the last, so the component doesnt re-render
export const useRouter = (read) => {
  const state = useRef({}).current;
  state.read = read;
  const [, update] = useState(0);
  const get = () => {
    const router = getRouter();
    if (state.router !== router || state.fn !== state.read || state.changes !== changes) {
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
    const stop = getRouter().subscribe(() => {
      changes++;
      check();
    });
    check();
    return stop;
  }, []);
  return state.shown;
};

export * from 'nav-router';
export const preactRouter = (options) => new PreactRouter(options);
export { preactRouter as createRouter, preactRouter as router };
