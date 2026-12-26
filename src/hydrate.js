import { each, isString } from './internal-helpers/utils.js';

export const hydrate = async (router, { data = {}, url, mount } = {}) => {
  if (mount === false) {
    router.config.mount = false;
  }
  const target = router.config.mount !== false && globalThis.document
    ? (isString(router.config.mount) ? document.querySelector(router.config.mount) : router.config.mount)
    : null;
  const dom = Boolean(target && (target.firstElementChild || target.textContent?.trim()));
  if (dom) {
    for (const slot of target.querySelectorAll?.('slot[data-fallback]') ?? []) {
      const template = document.createElement('template');
      template.innerHTML = slot.dataset.fallback;
      slot._fb = [...template.content.childNodes];
      delete slot.dataset.fallback;
    }
  }

  // the route whose layout has a slot in the server's html, for each that a browser would begin with further out
  const { $slots } = data;
  delete data.$slots;
  const { createView } = router;
  router.createView = function(options) {
    const view = createView.call(this, options);
    each($slots, (id, slot) => {
      if (view?.route?.id === id) {
        view.noteSlot?.(slot);
      }
    });
    return view;
  };

  const { updateEntries } = router.navigator;
  if (url != null) {
    router.navigator.updateEntries = function() {
      updateEntries.call(this);
      this.entry = { ...this.entry, url: String(url) };
    };
  }
  const state = router.hydrating = {
    data,
    dom,
    clear: dom ? () => target.replaceChildren() : null,
    // the server sent data for each route on its page. when the browser has more or fewer, a load that
    // failed there or a guard that refuses here, it's another page and renders as start() would
    adopt(activeRoutes) {
      if (
        activeRoutes.length !== Object.keys(data).length
        || !activeRoutes.every(({ route }) => Object.hasOwn(data, route.id))
      ) {
        state.clear?.();
        state.dom = false;
      }
      state.clear = null;
    },
  };
  try {
    return await router.start({ url });
  }
  finally {
    delete router.navigator.updateEntries;
    delete router.createView;
    if (router.hydrating === state) {
      // no page took the server's over, as when a guard sends somebody to sign in: it can't stay up
      state.clear?.();
      delete router.hydrating;
    }
  }
};
