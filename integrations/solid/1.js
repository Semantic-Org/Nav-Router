import { View } from 'nav-router';
import { ReactiveRouter } from 'nav-router/reactive';
import {
  $PROXY,
  batch,
  catchError,
  createComponent,
  createComputed,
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

// a solid component. its props are the router's reactive context, so it updates only for the keys it read,
// plus a layout's slots: the view below it as children, and each named slot under its name
export class SolidView extends View {
  slots = {};

  // a signal holding the view that fills a slot of this layout
  getSlot(name = 'children') {
    return this.slots[name] ??= this.router.createSignal(null, { equals: Object.is });
  }

  renderSlot(name) {
    return this.getSlot(name).get()?.render();
  }

  findSlot() {
    return this.findLayout() ?? super.findSlot();
  }

  create({ context, target, anchor }) {
    const { context: live, update } = this.router.liveContext(context);
    this.props = new Proxy(live, {
      // any other name a layout reads is a slot, children or a named one, filled or not
      get: (props, key) => (key in props || typeof key === 'symbol' ? props[key] : this.renderSlot(key)),
      // solid's mergeProps() and splitProps() copy the props of an object without $PROXY, and would miss a slot
      has: (props, key) => key === $PROXY || key in props,
    });
    this.tell = update;
    if (target instanceof SolidView) {
      this.filled = target.getSlot(this.slot);
      this.filled.set(this);
    }
    else {
      // no owner, since an effect of a view that is leaving can be what brought this one
      createRoot((end) => {
        this.end = end;
        insert(target, () => this.render(), anchor);
      }, null);
    }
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

  attempt(fn, context) {
    try {
      fn();
    }
    catch (error) {
      report(() => this.onError(error, context));
    }
  }
}

export * from 'nav-router';
export const solidRouter = (options) => new SolidRouter(options);
export { solidRouter as createRouter, solidRouter as router };
