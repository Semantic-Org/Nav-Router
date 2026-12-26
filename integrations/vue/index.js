import { ComponentView, getRouter, setRouter } from 'nav-router';
import { navLinkProps } from 'nav-router/internal/nav-link';
import { ReactiveRouter } from 'nav-router/reactive';
import {
  computed,
  createApp,
  customRef,
  effectScope,
  getCurrentInstance,
  h,
  inject,
  markRaw,
  nextTick,
  onActivated,
  onBeforeMount,
  onBeforeUnmount,
  onErrorCaptured,
  onMounted,
  provide,
  queuePostFlushCb,
  ReactiveEffect,
  shallowReactive,
  shallowRef,
} from 'vue';

// one slot of a layout, or the one an app is mounted with. a view replacing another re-renders the slot
// and not the layout around it. keyed, so two routes that share a component dont share its state
const Slot = {
  props: ['fills', 'name', 'root'],
  setup(props) {
    return () => {
      const view = props.fills[props.name];
      const outlet = view && h(Outlet, { key: view.id, view });
      // vue can't go on from a view that failed halfway onto the page unless something else is there. a
      // layout takes an empty slot away, and nothing does that for the root, so it holds a list
      return props.root ? [outlet] : outlet;
    };
  },
};

// vue gives a component its own copy of the slots, so a name that isn't among them is noted by what stands behind it
export const noteReads = (view, slots) =>
  Object.setPrototypeOf(slots, new Proxy({}, { get: (_, name) => view.noteSlot(name) }));

// one view as a vue component. a function with no declared props is called with the context itself
// as a component it would get a copy, and re-render for every key in it and not only those it read
const Outlet = {
  props: ['view'],
  setup({ view }) {
    const component = view.view;
    catchErrors(view.router, view);
    const onVnodeBeforeMount = ({ component }) => noteReads(view, component.slots);
    return () =>
      typeof component === 'function' && !component.props
        ? component(view.live, { slots: noteReads(view, view.slots), attrs: {} })
        : h(component, { ...view.props, onVnodeBeforeMount }, view.slots);
  },
};

// an error that stops a component rendering fails its view, and the layouts around it stay
// one in a handler, a hook or a watcher leaves its view up, as in any vue app, and goes to onError
// or to the app's own errorHandler. unhandled, vue throws it in development and stops rendering
const catchErrors = (router, around) => {
  const { config } = getCurrentInstance().appContext;
  onErrorCaptured((error, instance, info) => {
    // for an error vue doesnt expect, such as an options api data() that throws, the instance is the
    // component that was updating, which can be Slot or Outlet around the failed view
    // for a function there is no instance
    const { type, props } = instance?.$ ?? {};
    let view = around;
    if (type === Slot) {
      view = props.fills[props.name];
    }
    else if (type === Outlet) {
      view = props.view;
    }
    if (renderErrors.test(info)) {
      view?.fail(error);
    }
    if (view?.failed) {
      return false;
    }
    if (!config.errorHandler) {
      router.onError(error, view?.context);
      return false;
    }
  });
};

// the router whose page a component is in, for a NavLink where two routers share a document
const pageRouter = Symbol('nav-router');

// the setup of whatever shows a router's top view, an app the router makes or a RouterView in an app of your own
const setupTop = (router, fills, name) => {
  provide(pageRouter, router);
  catchErrors(router);
  return () => h(Slot, { fills, name, root: true });
};

// the RouterView each router shows its top view in, or null once that was taken away. a router that
// never had one has an app at its mount
const places = new WeakMap();

// a router with `mount: false` can start before its RouterView is there, on a server and when the browser takes
// over from one, and its views wait in a place of their own. page is the one the server drew, if it is this one, and
// user the one it was taken over for
const findPlace = (router) => {
  if (router.config.mount === false && !places.get(router)) {
    const page = router.hydrating?.isServed?.() ? router.page : null;
    places.set(router, { fills: shallowReactive({}), isWaiting: true, page, user: router.user });
  }
  return places.get(router);
};

// vue's names for the errors that stop a component rendering: words in development, a code in production
const renderErrors = /^(setup function|render function|component update)$|#runtime-(0|1|15)$/;

// a view inside a layout renders where its template has <slot />, or <slot name="sidebar" /> for a named
// slot, so a layout is plain vue and what it provides reaches the views inside it
// a view with no vue layout above it gets a vue app
export class VueView extends ComponentView {
  static place = 'element';
  static count = 0;

  // a key of its own, for the slot it fills
  id = VueView.count++;

  slotName = this.slot ?? 'default';

  // the views inside this one, by the name of the slot each fills
  fills = shallowReactive({});

  // their names as one string, so a slot passing from one view to another doesnt re-render the layout
  filled = computed(() => Object.keys(this.fills).sort().join(' '));

  findSlot() {
    const { parent, router, slot } = this;
    if (parent || slot) {
      return this.findLayout() ?? super.findSlot();
    }
    return findPlace(router) ?? super.findSlot();
  }

  // rendered by its layout or a RouterView, or by an app: one app for every view at the mount, so plugin
  // state outlives the page, and one of its own for a view in a dom layout's slot
  create({ context }) {
    const { parent, router, target } = this;
    const { context: live, update } = router.liveContext(context);
    this.live = live;
    this.tell = update;
    if (target.fills) {
      this.holder = target;
    }
    else if (parent) {
      this.holder = this.ownApp = router.mountApp(this);
    }
    else {
      this.holder = router.app ??= router.mountApp(this);
    }
    this.holder.fills[this.slotName] = this;
  }

  update(context) {
    this.tell(context);
  }

  fail(error) {
    super.fail(error);
    this.leaveSlot();
  }

  // the mount belongs to the router's app, which lives until the router stops
  destroy() {
    this.leaveSlot();
    this.ownApp?.unmount();
    if (this.parent) {
      super.destroy();
    }
  }

  // the slot it filled shows its fallback, until another view fills it
  leaveSlot() {
    const { holder, slotName } = this;
    if (holder?.fills[slotName] === this) {
      delete holder.fills[slotName];
    }
  }

  // only the props the component declares, since vue would write any other on its element as an attribute
  get props() {
    const { live } = this;
    const { props = [] } = this.view;
    const names = Array.isArray(props) ? props : Object.keys(props);
    return Object.fromEntries(names.filter((name) => name in live).map((name) => [name, live[name]]));
  }

  // only the slots a view fills, so an empty one shows the layout's own fallback
  get slots() {
    const { fills, filled } = this;
    const names = filled.value.split(' ').filter(Boolean);
    return Object.fromEntries(names.map((name) => [name, () => [h(Slot, { fills, name })]]));
  }
}

// reactions held back by a batch, each run once when the outermost batch ends. one queue per page, like vue's
let batchDepth = 0;
const heldReactions = new Set();

// the mount of the app that takes over a server's html, held until every view of the page is in its place
let heldMount = null;

const mountHeld = () => {
  const mount = heldMount;
  heldMount = null;
  mount?.();
};

// ReactiveRouter on vue's reactivity
export class VueRouter extends ReactiveRouter {
  static View = VueView;

  // inherits ReactiveRouter.defaults by prototype, so a plugin's default is a setting whenever it is imported
  static defaults = {
    __proto__: ReactiveRouter.defaults,
    // called with a vue app before it mounts, for what every view shares: plugins, global components,
    // provides. there is one app, and another for each slot of a layout that is plain dom
    setupApp: null,
  };

  app = null;

  // the helpers read this router before it starts, for a header that renders above its RouterView
  constructor(options) {
    super(options);
    // an app may keep it in a ref or in data(), and vue would hand back a proxy of it
    markRaw(this);
    const current = getRouter();
    if (!current || places.get(current) === null) {
      setRouter(this);
      helpersRouter.value = this;
    }
  }

  start(options) {
    const started = super.start(options);
    helpersRouter.value = this;
    return started;
  }

  // a vue app where a view goes. it has fills, as a layout does, for the view there now
  mountApp({ parent, target, slotName }) {
    // createSSRApp comes from hydrate(), so an app without a server doesn't carry it
    const createHydrated = !parent && this.hydrating?.dom && this.hydrating.createSSRApp;
    const app = (createHydrated || createApp)({ setup: () => setupTop(this, app.fills, slotName) });
    app.fills = shallowReactive({});
    this.config.setupApp?.(app);
    heldMount = () => app.mount(target);
    if (!createHydrated) {
      mountHeld();
    }
    return app;
  }

  stop() {
    super.stop();
    const { app } = this;
    if (app) {
      // let go of both first: a RouterView in the app stops the router again as it goes
      this.app = null;
      places.delete(this);
      app.unmount();
    }
    // a header beside a RouterView is still up, and goes on using the helpers
    if (places.get(this)) {
      setRouter(getRouter() ?? this);
    }
    helpersRouter.value = getRouter();
  }

  /*******************************
            Provider
  *******************************/

  // a ref that tracks and triggers by hand, so equals decides what counts as a change
  createSignal(initialValue, { equals }) {
    let value = initialValue;
    const cell = customRef((track, trigger) => ({
      get() {
        track();
        return value;
      },
      set(next) {
        if (!equals(value, next)) {
          value = next;
          trigger();
        }
      },
    }));
    return {
      get: () => cell.value,
      set: (next) => {
        cell.value = next;
      },
      peek: () => value,
    };
  }

  // an effect in a detached scope, so a router started inside a component isnt disposed with it
  // it runs as soon as what it read changes, as ReactiveRouter expects, and not on vue's next tick
  createReaction(fn) {
    let isFirst = true;
    const scope = effectScope(true);
    const reaction = scope.run(() =>
      new ReactiveEffect(() => {
        const first = isFirst;
        isFirst = false;
        fn(first);
      })
    );
    reaction.scheduler = () => (batchDepth ? heldReactions.add(reaction) : this.runReaction(reaction));
    reaction.run();
    return () => scope.stop();
  }

  runReaction(reaction) {
    if (reaction.dirty) {
      reaction.run();
    }
  }

  // vue has no untracked read, so fn runs in an effect of its own that is stopped at once
  untrack(fn) {
    const reader = new ReactiveEffect(fn);
    try {
      return reader.run();
    }
    finally {
      reader.stop();
    }
  }

  // vue renders on its next tick, so a batch is on screen only after that tick
  batch(fn) {
    let result;
    batchDepth++;
    try {
      result = fn();
    }
    finally {
      if (--batchDepth === 0) {
        mountHeld();
        for (const reaction of heldReactions) {
          heldReactions.delete(reaction);
          this.runReaction(reaction);
        }
      }
    }
    return Promise.all([result, nextTick()]);
  }
}

// stops a router whose RouterView goes, and not the app that RouterView stands in, as router.stop() would
const stopAlone = (router) => {
  const { app } = router;
  router.app = null;
  router.stop();
  router.app = app;
};

// starts its router as it mounts, and stops it as it is taken away
const Place = {
  props: ['router'],
  setup({ router }) {
    const found = findPlace(router);
    const place = found ?? { fills: shallowReactive({}) };
    const isStarted = place.isWaiting && router.navigator.attached;

    // the page is in one RouterView at a time, the last to ask for it. on a server nobody asks
    const owner = place.owner ??= shallowRef(null);
    const me = {};
    const takePage = () => {
      place.isWaiting = false;
      owner.value = me;
      if (router.navigator.attached) {
        const current = places.get(router);
        if (current === place) {
          return;
        }
        if (!current) {
          throw new Error('RouterView: it starts the router itself, so remove the call to start()');
        }
        // it went on in a newer place while a KeepAlive held this one
        stopAlone(router);
      }
      places.set(router, place);
      router.start();
    };

    // before any onMounted in the app, so one that navigates finds the router started
    // vue runs neither hook on a server, so nothing starts there
    onBeforeMount(takePage);
    onActivated(takePage);

    // an app that changes its shell takes this RouterView away and adds one for the same router in one update, and
    // the page moves there. so the router stops when the update is over, unless another RouterView has the page
    onBeforeUnmount(() => {
      queuePostFlushCb(() => {
        if (places.get(router) === place && owner.value === me) {
          stopAlone(router);
          places.set(router, null);
        }
      });
    });

    // vue has an element here when it takes over html, and it doesnt compare fixed text or attributes. so html
    // that is not of the page the router is on is dropped first, and that page rendered once the app is mounted
    const isServed = router.page && router.page === place.page && router.user === place.user;
    const isDrawn = shallowRef(!getCurrentInstance().vnode.el || !isStarted || isServed);
    onMounted(() => {
      isDrawn.value = true;
    });

    const renderTop = setupTop(router, place.fills, 'default');
    return () => isDrawn.value && (owner.value ?? me) === me ? renderTop() : null;
  },
};

// the router's pages inside a vue app of your own: <RouterView :router="app" />
// they are part of that app, so its plugins, its global components and what it provides reach every view
// the key gives another router a place of its own
export const RouterView = {
  name: 'RouterView',
  props: ['router'],
  setup: (props) => () => {
    // vue-router has a component of this name that takes none, and goes in layouts
    if (!props.router) {
      throw new Error(
        'RouterView: pass it your router, as in `<RouterView :router="app" />`. In a layout, write `<slot />`',
      );
    }
    return h(Place, { key: props.router, router: props.router });
  },
};

// the router that the helpers read, for a NavLink beside a RouterView: getRouter() can't tell vue when another takes over
const helpersRouter = shallowRef(null);

// a link that says when it leads to this page, or to a section this page is in:
// <NavLink to="member" :args="{ id: 'ada' }">. whatever else it is given goes on the <a>, and a ref is that <a>
export const NavLink = /* @__PURE__ */ Object.assign(
  ({ to, args }, { attrs, slots }) => {
    // on a server each request has a router of its own, which getRouter() knows
    const router = inject(pageRouter, null) ?? (helpersRouter.value && getRouter());
    return h('a', navLinkProps(router, to, args, attrs), slots.default?.());
  },
  { displayName: 'NavLink', props: ['to', 'args'] },
);

export * from 'nav-router';
export const vueRouter = (options) => new VueRouter(options);
export { vueRouter as createRouter, vueRouter as router };
