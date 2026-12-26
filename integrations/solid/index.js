import {
  getNextElement,
  insert,
  isServer,
  registerDelegatedRoot,
  runHydrationEvents,
  spread,
  ssrElement,
  unregisterDelegatedRoot,
} from '@solidjs/web';
import { ComponentView, getRouter, setRouter } from 'nav-router';
import { createDeferred } from 'nav-router/internal/deferred';
import { navLinkProps } from 'nav-router/internal/nav-link';
import { isPromise, noop } from 'nav-router/internal/utils';
import { ReactiveRouter } from 'nav-router/reactive';
import {
  createComponent,
  createEffect,
  createMemo,
  createRenderEffect,
  createRoot,
  createSignal,
  Errored,
  flush,
  getObserver,
  getOwner,
  isHydrating,
  NotReadyError,
  onCleanup,
  onSettled,
  resolve,
  runWithOwner,
  untrack,
} from 'solid-js';

// a component reads what is on the screen, and the router what it wrote last
const createCell = (value, equals = Object.is) => {
  // nothing renders again on a server, and solid doesn't let a signal be written there
  if (isServer) {
    const get = () => value;
    return { get, set: (next) => (value = next), peek: get };
  }
  // wrapped in an object, since solid would call a value that is a function
  const [read, write] = createSignal({ value }, { ownedWrite: true });
  return {
    get: () => read().value,
    set: (next) => {
      if (!equals(value, next)) {
        value = next;
        write({ value });
      }
    },
    peek: () => value,
  };
};

// core's getRouter() tells nobody when it answers with another router, so a NavLink beside a RouterView reads this too
const changes = createCell(0);
const countChange = () => changes.set(changes.peek() + 1);

// a layout prop or a RouterView, holding the view that fills it. solid renders the view where the prop is
// read, so it gets the context there, and disposes it when another takes its place
class Slot {
  view = createCell(null);
  isHidden = createCell(false);

  fill(view) {
    view.container = this;
    this.view.set(view);
  }

  empty(view) {
    if (this.view.peek() === view) {
      this.view.set(null);
    }
  }

  // hidden, it is an empty text: solid keeps hold of the server's html for a node that isn't in the page, and
  // lets go of it for null
  render() {
    return this.isHidden.get() ? document.createTextNode('') : this.view.get()?.render();
  }

  // the page a server drew, or was asked to draw. by now it can be another one, or somebody else's
  take(router) {
    if (this.page !== router.page || this.user !== router.user) {
      this.redraw();
    }
    return createMemo(() => this.render());
  }

  // solid doesn't compare the html it takes over with the page, so where the two differ what is there is
  // dropped, and the page rendered new
  redraw() {
    const { isHidden } = this;
    // a signal of its own, since one written now still reads as it was in a render that comes first
    this.isHidden = createCell(true);
    isHidden.set(true);
    onSettled(() => this.isHidden.set(false));
  }
}

// a slot that is an element: the mount, or a <slot> in a layout that isnt solid's
// it gets a solid root of its own, since solid handles delegated events like clicks only under one
class ElementSlot extends Slot {
  constructor(element) {
    super();
    this.element = element;
  }

  open(screen) {
    const { element } = this;
    registerDelegatedRoot(element);
    const end = screen.openRoot(() => insert(element, () => this.render(), null));
    this.end = () => {
      unregisterDelegatedRoot(element);
      end();
    };
  }
}

// a solid component. its props are the router's reactive context, so it updates only for the keys it read,
// plus a layout's slots: the child view as children, and each named slot under its name
export class SolidView extends ComponentView {
  static place = 'element';
  slots = {};

  getSlot(name = 'children') {
    return this.slots[name] ??= new Slot();
  }

  // the top view goes in the RouterView, or in the mount without one
  findSlot() {
    const { parent, router, slot } = this;
    return (parent || slot ? this.findLayout()?.getSlot(slot) : router.screen.top) ?? super.findSlot();
  }

  create({ context, target }) {
    const { router } = this;
    const { context: live, update } = router.liveContext(context);
    Object.defineProperty(live, 'children', { get: () => this.getSlot().render(), enumerable: true });
    // any other name a layout reads is a named slot, filled or not
    this.props = new Proxy(live, {
      get: (props, key) => {
        if (key in props || typeof key === 'symbol') {
          return props[key];
        }
        return this.getSlot(key).render() ?? this.noteSlot(key);
      },
    });
    this.tell = update;
    // `mount: false` and no RouterView: the router is asked for its state alone
    if (target === router) {
      return;
    }
    let container = target;
    if (!(target instanceof Slot)) {
      container = new ElementSlot(target);
      const { hydrating } = router;
      // a server's html is taken over at the end of the batch, once every view is in its slot
      if (this.parent || !hydrating?.dom) {
        container.open(router.screen);
      }
      // html solid can't take over: core's hydrate() was called, or the page was compiled without ssr
      else if (!hydrating.takeOver || !hydrating.hasKeys(target)) {
        target.replaceChildren();
        container.open(router.screen);
      }
    }
    // the mount keeps its root across pages, so a page stays up until the next is ready
    if (!this.parent) {
      router.screen.top = container;
    }
    container.fill(this);
  }

  update(context) {
    this.tell(context);
  }

  destroy() {
    const { container } = this;
    this.container = null;
    container?.empty(this);
    if (container instanceof ElementSlot && this.parent) {
      this.router.attempt(container.end, this.context);
      super.destroy();
    }
  }

  // catches an error at any time, since an uncaught one stops solid for good
  // view.fail() runs once the failed update is over and the slot is empty again
  // an onError that throws is rethrown to the window, for the same reason
  render() {
    const draw = () => createComponent(this.view, this.props);
    const fallback = (error) => {
      const isTakenOver = isHydrating();
      onSettled(() => {
        this.destroy();
        // what the server drew for this view is still there
        if (isTakenOver) {
          this.router.screen.top.redraw();
        }
        try {
          this.fail(error());
        }
        catch (thrown) {
          reportError(thrown);
        }
      });
    };
    return Errored({
      get children() {
        return draw();
      },
      fallback,
    });
  }
}

// solid can re-run a plain function once a memo has loaded, but not an async one
// that one fails, and solid's own error says nothing, so the message names it
const nameNotReady = (fn, name) => (context) => {
  const answer = fn(context);
  return isPromise(answer)
    ? answer.catch((error) => {
      throw error instanceof NotReadyError
        ? new Error(`${name} is async and read a memo that is still loading. Read the memo in a plain function`, {
          cause: error,
        })
        : error;
    })
    : answer;
};

// solid's resolve() isn't there on a server, so a hook that read a loading memo runs again once it has loaded
const retryWhenLoaded = (fn) => {
  try {
    return fn();
  }
  catch (error) {
    if (!(error instanceof NotReadyError)) {
      throw error;
    }
    return Promise.resolve(error.source).then(() => retryWhenLoaded(fn));
  }
};

// the router state solid has on screen, which trails what the router last wrote
// solid stages a write until its update is on screen, and a page waiting on its own data can hold that back
class Screen {
  // the owner of the router's roots, since solid refuses a root with none inside an effect
  owner = runWithOwner(null, () => createRoot(() => getOwner()));
  cells = {};
  waiting = [];
  // the slot of the router's top view, null once it has stopped
  top = undefined;
  // ends the shell hydrate() was given
  end = null;

  constructor() {
    const [updates, countUpdate] = createSignal(0, { ownedWrite: true });
    this.countUpdate = countUpdate;
    this.openRoot(() => {
      createEffect(updates, () => {
        for (const resolve of this.waiting.splice(0)) {
          resolve();
        }
      });
    });
  }

  // a root that nothing disposes but its own end, wherever the app starts its router
  openRoot(fn) {
    return runWithOwner(this.owner, () =>
      createRoot((end) => {
        fn();
        return end;
      }));
  }

  // a slot for the page of a router that starts before its RouterView is there
  hold() {
    this.top = new Slot();
    this.top.isWaiting = true;
  }

  // resolves once what was written is on screen. solid holds a whole update back while something it shows is
  // loading, so a count written with it renders at the same moment
  whenShown() {
    const shown = new Promise((resolve) => this.waiting.push(resolve));
    this.countUpdate((count) => count + 1);
    return shown;
  }
}

// the reaction that is running, so a hook inside it can say which memo it waits for
let running = null;

// ReactiveRouter on solid's signals and effects
export class SolidRouter extends ReactiveRouter {
  static View = SolidView;

  constructor(options) {
    super(options);
    const { identity } = this.config;
    if (typeof identity === 'function') {
      this.config.identity = this.whenReady(nameNotReady(identity, '`identity`'));
    }
    // the helpers read this router before it starts, for a header that renders beside its RouterView
    const current = getRouter();
    if (!current || current.screen?.top === null) {
      setRouter(this);
      countChange();
    }
  }

  createSignal(value, { equals }) {
    return createCell(value, equals);
  }

  defineCell(key, equals, target = this) {
    const cell = this.createSignal(target[key], { equals });
    Object.defineProperty(target, key, {
      get: () => (getObserver() ? cell.get() : cell.peek()),
      set: cell.set,
      enumerable: true,
      configurable: true,
    });
    // the first signals are the router's own, defined before this class's constructor runs
    this.screen ??= new Screen();
    if (target === this) {
      this.screen.cells[key] = cell;
    }
  }

  // a click handler runs outside any reaction, so its props read what is on screen here
  liveContext(context) {
    const live = super.liveContext(context);
    const { page, user } = this.screen.cells;
    Object.defineProperty(live.context, 'user', { get: user.get, enumerable: true });
    if (context.page === this.page) {
      Object.defineProperty(live.context, 'page', { get: page.get, enumerable: true });
    }
    return live;
  }

  createReaction(fn) {
    let isFirst = true;
    let failure = null;
    let question = null;
    const run = () => {
      const outer = running;
      const reaction = running = { question: null };
      try {
        fn(isFirst);
      }
      catch (error) {
        if (!isFirst) {
          throw error;
        }
        failure = { error };
      }
      finally {
        running = outer;
        isFirst = false;
        question = reaction.question;
      }
      if (question?.notReady) {
        throw question.notReady;
      }
    };
    // an async memo that fails comes here without a re-run. whoever waits on it reports the error: a hook's
    // promise, or the navigation calling identity. otherwise it goes to onError
    // in a microtask, since an onError that throws inside an effect stops solid for good
    const failed = (error) => {
      const isToldElsewhere = question?.waiting || question?.asking?.aborted === false;
      question?.waiting?.reject(error);
      if (!isToldElsewhere) {
        queueMicrotask(() => this.onError(error, this.page && question?.route?.viewContext(this.page)));
      }
    };
    const end = this.screen.openRoot(() => createEffect(run, { effect: () => {}, error: failed }));
    // solid would log a first run that throws and carry on, but the navigation has to know
    if (failure) {
      end();
      throw failure.error;
    }
    return end;
  }

  evaluateHook(route, fn, context, options) {
    if (typeof fn !== 'function') {
      return fn;
    }
    const ask = nameNotReady(fn, `route '${route.id}': \`${fn.name || 'a hook'}\``);
    return super.evaluateHook(route, this.whenReady(ask, context), context, options);
  }

  // a hook can read an async memo that is still loading, such as a session. solid throws NotReadyError and
  // re-runs the reaction once the memo has loaded, so until then the hook returns a promise
  whenReady(fn, { route, signal } = {}) {
    const question = { route };
    signal?.addEventListener('abort', () => question.waiting?.reject(signal.reason), { once: true });
    return (context) => {
      if (isServer) {
        return retryWhenLoaded(() => fn(context));
      }
      // a navigation calls identity outside any reaction, so solid's resolve() waits for the memo instead
      if (!running) {
        question.asking = context.signal;
        return resolve(() => fn(context)).finally(() => {
          if (question.asking === context.signal) {
            question.asking = null;
          }
        });
      }
      const { waiting } = question;
      running.question = question;
      question.waiting = question.notReady = null;
      try {
        const answer = fn(context);
        waiting?.resolve(answer);
        question.wasAnswered = true;
        return answer;
      }
      catch (error) {
        if (!(error instanceof NotReadyError)) {
          waiting?.reject(error);
          question.wasAnswered = true;
          throw error;
        }
        question.notReady = error;
        // a navigation waits only for a hook's first result. a later one arrives with its own re-run
        if (route && question.wasAnswered) {
          return new Promise(noop);
        }
        question.waiting = waiting ?? createDeferred();
        return question.waiting.promise;
      }
    };
  }

  untrack(fn) {
    return untrack(fn);
  }

  // solid's server build keeps no signal going, so a test under plain node would wait or fail without a word
  // renderPage() has made a place for the page by now
  async start(options) {
    if (isServer && !this.screen.top) {
      throw new Error(
        "start: this is Solid's server build. In a test, run node with `--conditions=browser`. On a server, call renderPage() from '@nav-router/solid/server'",
      );
    }
    const started = super.start(options);
    countChange();
    return started;
  }

  batch(fn) {
    const result = fn();
    if (isServer) {
      return result;
    }
    const shown = this.screen.whenShown();
    this.flush();
    this.hydrating?.takeOver?.(this.screen.top);
    return shown.then(() => result);
  }

  // renders what was written now
  flush() {
    this.attempt(flush);
  }

  // solid finishes what it was doing before rethrowing what a component threw as it was disposed, so
  // the error is reported and the navigation goes on
  attempt(fn, context) {
    try {
      fn();
    }
    catch (error) {
      this.onError(error, context);
    }
  }

  stop() {
    super.stop();
    this.flush();
    const { screen } = this;
    const end = screen.end ?? screen.top?.end;
    if (end) {
      // first, so a RouterView that goes with its shell has no router left to stop
      screen.top = screen.end = null;
      this.attempt(end);
    }
    // a RouterView is still up, so start() shows its pages there again, and a header beside it goes on using
    // the helpers
    else if (screen.top) {
      setRouter(getRouter() ?? this);
    }
    countChange();
  }
}

// stops the router of a RouterView that is taken away, unless its page has moved to another. a shell around it
// stays, and may show it again
const leave = (router, slot) => {
  const { screen } = router;
  if (screen.top === slot) {
    const { end } = screen;
    screen.end = null;
    try {
      router.stop();
    }
    finally {
      Object.assign(screen, { top: null, end });
    }
  }
};

// what a RouterView shows. it starts the router as it mounts, and stops it as it is taken away
const showPages = (router) => {
  const { screen } = router;
  // hydrate() or renderPage() has started it, and its page waits here
  if (screen.top?.isWaiting && (isServer || router.navigator.attached)) {
    const { top } = screen;
    // a server may render it again, once what is around it has loaded
    top.isWaiting = isServer;
    // a server's render ends before the router's page has been read
    if (!isServer) {
      onCleanup(() => leave(router, top));
    }
    return top.take(router);
  }

  const slot = new Slot();
  // a server's page and no hydrate(): nobody can say whose it is
  if (isHydrating()) {
    slot.redraw();
  }
  // before the app's own effects, so one that navigates finds the router started
  createRenderEffect(noop, () => {
    // solid runs this on a server too
    if (isServer) {
      return;
    }
    const { top } = screen;
    if (!router.navigator.attached) {
      screen.top = slot;
      router.start();
      return;
    }
    if (!top || top.element) {
      throw new Error(
        'RouterView: it starts the router itself, so remove the call to start(), or give hydrate() your shell',
      );
    }
    // the same router in another RouterView: its page moves here. in a batch of the router's own, so a page
    // whose cleanup throws goes to onError, where solid would stop for good
    screen.top = slot;
    queueMicrotask(() =>
      router.batch(() => {
        const view = top.view.peek();
        if (view) {
          top.empty(view);
          slot.fill(view);
        }
      })
    );
  });
  onCleanup(() => leave(router, slot));
  return createMemo(() => slot.render());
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
// the element is made as solid's compiler makes `<a {...own} {...props} />`, since <Dynamic> is 2 kB more
export const NavLink = (props) => {
  const link = () => {
    changes.get();
    return navLinkProps(getRouter(), props.to, props.args, props);
  };
  const own = {
    get href() {
      return link().href;
    },
    get 'aria-current'() {
      return link()['aria-current'];
    },
  };
  const sources = [own, props];
  const isTarget = (key) => key === 'to' || key === 'args';
  if (isServer) {
    return ssrElement('a', sources, undefined, true, isTarget);
  }
  const element = getNextElement(() => document.createElement('a'));
  spread(element, sources, false, isTarget);
  runHydrationEvents();
  return element;
};

export * from 'nav-router';
export const solidRouter = (options) => new SolidRouter(options);
export { solidRouter as createRouter, solidRouter as router };
