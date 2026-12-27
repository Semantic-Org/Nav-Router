import { isArray, isFunction, isNumber, isString } from './internal-helpers/utils.js';

// a view on the page, with a three-part life: it is created in its slot, updated with its context,
// and destroyed. it renders nothing: a kind extends it and writes create, update and destroy.
// findSlot says what the view goes in, and the views above it are in reach for that. as written
// here it is the dom's answer, the <slot> element a layout above wrote, with the place, the slot's
// fallback and the taking away that go with an element. a kind whose framework has slots of its
// own says what a slot is by writing its own findSlot
export class View {
  // how a view is handed its place: 'anchor', a target and the node to insert before, with
  // nothing of ours around the view, or 'element', an element that is the view's alone
  static place = 'anchor';

  constructor({ router, view, placement }) {
    this.router = router;
    this.view = view;
    this.placement = placement;
    this.parent = placement.parent;
    this.slot = placement.slot;
  }

  // the views this one hangs inside, nearest first, each a layout with its route
  get ancestors() {
    const views = [];
    for (let view = this.parent; view; view = view.parent) {
      views.push(view);
    }
    return views;
  }

  // the view's life begins: its slot is found, its place opened there, and it is created. apart
  // from the constructor, so a view that extends this has its own fields in place before create runs.
  // a view that fails to render goes to onError and stands empty, with nothing of it left behind,
  // and the page stands. what goes inside a layout that failed has no slot, which is not a failure of its own
  start(context) {
    // the route it is drawn on, where a status view's context has the route it speaks for
    this.route = this.placement.route ?? context.route;
    this.context = context;
    this.failed = this.parent?.failed;
    if (!this.failed) {
      try {
        this.target = this.findSlot();
        this.open();
        this.create({ view: this.view, context, target: this.target, anchor: this.endAnchor, element: this.target });
        this.project();
      }
      catch (error) {
        this.destroy();
        this.fail(error);
      }
    }
    return this;
  }

  // true for a failed view or the error view standing in for one, so the next page re-creates it
  // the error view cannot set failed itself, since layouts hide any slot whose view has failed
  get retry() {
    return Boolean(this.failed || this.error);
  }

  // reports to onError once, shows the slot's fallback, and replaces a non-slot view with the nearest error view
  // called from an integration's error handler; destroyed outside that handler or when the next page re-creates it
  fail(error) {
    if (!this.failed) {
      this.failed = true;
      this.showFallback();
      this.router.onError(error, this.context);
      if (!this.ended && !this.slot && this.target && !['error', 'loading'].includes(this.context?.page?.status)) {
        this.router.showErrorView(this, error);
      }
    }
  }

  /*******************************
            The Three
  *******************************/

  create({ view, context, target, anchor, element }) {}

  update(context) {}

  // a kind ends what it made, then calls this, which takes the view's nodes and place away
  destroy() {
    if (this.destroyed) {
      return;
    }
    this.destroyed = true;
    for (const node of [...this.nodes, this.startAnchor, this.endAnchor]) {
      node?.remove();
    }
    this.showFallback();
    this.fallback = null;
  }

  /*******************************
              Place
  *******************************/

  // the element this view goes in, and for an anchored view the two empty text nodes that bound
  // what it rendered. a slot's own children, its fallback, wait aside while the view fills it.
  // an element view is handed its target as it is: a slot is the view's alone, and the mount is
  // the router's, where the app said it goes, so a framework mounts in it its own way. only a
  // shadow host is shared, its children the views of all its slots, so there an element view is
  // given an element of its own, with no box
  open() {
    let { target } = this;
    // a slot that is not an element is its kind's own, and has no place in the dom to open
    if (!target?.nodeType) {
      return;
    }
    const anchored = this.constructor.place === 'anchor';
    const hydrating = this.router.hydrating?.dom;
    if (this.host && !anchored) {
      this.wrapper = this.target = target = target.appendChild(document.createElement('div'));
      target.style.display = 'contents';
    }
    if (target.localName === 'slot') {
      this.fallback = hydrating ? (target._fb ?? []) : [...target.childNodes];
      delete target._fb;
      if (!hydrating) {
        target.replaceChildren();
      }
    }
    if (anchored) {
      // anchors are empty text nodes, which take no space and serialize to nothing
      // in a shadow host they are comments, since any text fills the default slot and hides its fallback
      const makeAnchor = () => this.host ? document.createComment('') : document.createTextNode('');
      this.startAnchor = target.insertBefore(makeAnchor(), !hydrating && this.parent ? null : target.firstChild);
      this.endAnchor = makeAnchor();
      hydrating ? target.append(this.endAnchor) : this.startAnchor.after(this.endAnchor);
    }
  }

  // a shadow host shows its own fallback once it is empty, so nothing is appended there
  // this.fallback is kept, since a failed view is destroyed later and its framework may empty the slot then
  showFallback() {
    this.wrapper?.remove();
    if (this.fallback) {
      this.target.append(...this.fallback);
    }
  }

  // what this view goes in: the mount at the top, otherwise the <slot> a layout above wrote
  findSlot() {
    const { parent, slot } = this;
    if (!parent && !slot) {
      const { mount } = this.router.config;
      if (mount === false) {
        return this.router;
      }
      const element = isString(mount) ? document.querySelector(mount) : mount;
      if (!element) {
        throw new Error(`view: nothing on the page matches the mount '${mount}'`);
      }
      return element;
    }
    const element = this.findSlotElement();
    if (!element) {
      const name = slot ? ` named '${slot}'` : '';
      throw new Error(`view: no layout above has a slot${name}`);
    }
    return element;
  }

  // the nearest layout with a <slot> for this view, among its own nodes or in the shadow root of
  // one of them, which projects the host's children by their slot attribute
  findSlotElement() {
    const { ancestors, slot } = this;
    // a layout that overrides findSlot places its own slots, so a <slot> in its output is ignored
    const layouts = (slot ? ancestors : ancestors.slice(0, 1))
      .filter((layout) => layout.findSlot === View.prototype.findSlot);
    for (const layout of layouts) {
      // asked for only where a layout has elements, since a server has no CSS
      const selector = slot ? `slot[name="${CSS.escape(slot)}"]` : 'slot:not([name])';
      for (const node of layout.nodes) {
        const inShadow = !!node.shadowRoot?.querySelector(selector);
        const found = inShadow || node.matches?.(selector) ? node : node.querySelector?.(selector);
        if (found) {
          this.host = inShadow ? node : null;
          return found;
        }
      }
    }
  }

  // the layout this view renders into, for an integration whose slots are props and not dom, or null
  // a named slot goes to the nearest layout whose route gives it a view, or names it with null, or else to the
  // nearest layout. that one can't say if it shows the slot, so a <slot> that a dom layout above really has comes first
  findLayout() {
    const { ancestors, parent, slot } = this;
    const layout = ancestors.find(({ route }) => route.slots[slot])
      ?? ancestors.find(({ route }) => slot in route.slots)
      ?? (this.findSlotElement() ? null : parent);
    return layout instanceof this.constructor ? layout : null;
  }

  // a shadow host projects its children by their slot attribute, so the view's elements carry it
  project() {
    if (this.host) {
      const { slot } = this;
      for (const node of this.wrapper ? [this.wrapper] : this.nodes) {
        if (node.nodeType === Node.ELEMENT_NODE) {
          slot ? node.setAttribute('slot', slot) : node.removeAttribute('slot');
        }
      }
    }
  }

  // what this view rendered
  get nodes() {
    if (!this.startAnchor) {
      return this.target?.nodeType ? [...this.target.childNodes] : [];
    }
    const nodes = [];
    for (let node = this.startAnchor.nextSibling; node && node !== this.endAnchor; node = node.nextSibling) {
      nodes.push(node);
    }
    return nodes;
  }
}

// the view for an app with no framework: a function of its context returning markup or a node, or an
// array of either. it cannot be told, so an update makes it again, with the focus put back where it was
export class DomView extends View {
  create({ view, context, target, anchor }) {
    if (this.router.hydrating?.dom || !target?.nodeType) {
      return;
    }
    const result = isFunction(view) ? view(context) : view;
    let nodes = isArray(result) ? result.flat(Infinity).filter(Boolean) : [result];
    // markup is a string, what html`` answers with, or a number. nothing else a view may answer with can be trimmed.
    // an array of it is one piece, as it is inside html`` and on a server
    if (nodes.every((node) => node?.trim || isNumber(node))) {
      const template = document.createElement('template');
      template.innerHTML = nodes.join('').trim();
      nodes = [template.content];
    }
    for (const node of nodes) {
      target.insertBefore(node?.localName === 'template' ? node.content.cloneNode(true) : node, anchor);
    }
  }

  // destroyed, and a new view begins where it stood. the new view is the answer, which tells its
  // route that what hung inside the old one has gone. the control that had the focus, found
  // again by its id, takes it back with its selection
  update(context) {
    const { router, view, placement } = this;
    const active = document.activeElement;
    const focused = this.nodes.some((node) => node.contains(active)) ? active : null;
    const selection = focused?.selectionStart != null && [focused.selectionStart, focused.selectionEnd];
    this.destroy();
    const next = new this.constructor({ router, view, placement }).start(context);
    const again = focused?.id && document.getElementById(focused.id);
    if (again) {
      again.focus();
      if (selection) {
        again.setSelectionRange(...selection);
      }
    }
    return next;
  }
}
