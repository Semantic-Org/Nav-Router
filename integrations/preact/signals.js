import { batch as signalsBatch, effect, signal, untracked } from '@preact/signals';
import { ReactiveRouter } from 'nav-router/reactive';

import { PreactRouter, PreactView } from './index.js';

// passes the reactive context to a component without reading it. spreading it, or passing it through h(),
// would read every getter, and page changes on every navigation, so every layout would re-render
// props() keeps the getters as descriptors for the component to read itself
export class SignalsView extends PreactView {
  props() {
    return Object.defineProperties({}, Object.getOwnPropertyDescriptors(this.context));
  }

  create({ context }) {
    const { context: live, update } = this.router.liveContext(context);
    this.tell = update;
    super.create({ context: live });
  }

  update(context) {
    this.tell(context);
  }
}

// ReactiveRouter on preact's signals and effects
export class SignalsRouter extends ReactiveRouter {
  static View = SignalsView;

  constructor(options) {
    super(options);
    PreactView.register(this);
  }

  notify() {
    super.notify();
    PreactView.tell(this);
  }

  stop() {
    PreactView.stop(this, () => super.stop());
  }

  // a preact signal compares by identity only, so equals is checked before the write
  createSignal(initialValue, { equals }) {
    const cell = signal(initialValue);
    return {
      get: () => cell.value,
      set: (value) => {
        if (!equals(cell.peek(), value)) {
          cell.value = value;
        }
      },
      peek: () => cell.peek(),
    };
  }

  // an effect treats a returned value as its cleanup, so the reaction returns nothing
  createReaction(fn) {
    let first = true;
    return effect(() => {
      const isFirst = first;
      first = false;
      fn(isFirst);
    });
  }

  untrack(fn) {
    return untracked(fn);
  }

  batch(fn) {
    return PreactRouter.flush(() => signalsBatch(fn));
  }
}

export * from './index.js';
export const signalsRouter = (options) => new SignalsRouter(options);
export { signalsRouter as createRouter, signalsRouter as router };
