import { isArray, isFunction, isNumber, isString } from './internal-helpers/utils.js';

// the contract between core and a kind of view. core calls create, update and destroy, and on a layout
// fillSlot and emptySlot. a kind calls rendered, destroyed and errored, and router.rendered() after each
// render. View renders nothing: a kind extends it and writes these methods for its framework
export class View {
  // false for a kind that cannot be updated in place, so an update creates it again
  static updatesInPlace = true;

  constructor({ router, view, placement }) {
    this.router = router;
    // the app's component, or its function for plain DOM. the router's root view has none
    this.view = view;
    this.placement = placement;
    // the layout view above it, and the name of the slot it fills
    this.parent = placement.parent ?? null;
    this.slot = placement.slot ?? 'default';
  }

  // the views this one hangs inside, nearest first, each a layout with its route
  get ancestors() {
    const views = [];
    for (let view = this.parent; view; view = view.parent) {
      views.push(view);
    }
    return views;
  }

  /*******************************
          Called by Core
  *******************************/

  // creates the view. nothing is in a slot yet
  create({ view, context }) {}

  // passes a new context to a view that is kept. returns the view that replaced this one, if one did
  update(context) {}

  // ends the view
  destroy() {}

  // on a layout: adds a view to one of its slots
  fillSlot(name, view) {}

  // on a layout: removes it
  emptySlot(name, view) {}

  /*******************************
          Called by a Kind
  *******************************/

  // how many places the view is rendered in: undefined before the first, 0 after the last was destroyed.
  // a layout can render a slot in more than one place, or move it
  renderCount;

  get isRendered() {
    return this.renderCount > 0;
  }

  // the framework rendered the view
  rendered() {
    this.renderCount = (this.renderCount ?? 0) + 1;
  }

  // the framework destroyed the view's component: because core destroyed the view, or because its layout
  // stopped rendering it, and then it can be rendered again
  destroyed() {
    this.renderCount = Math.max(0, (this.renderCount ?? 0) - 1);
    this.router.viewDestroyed(this);
  }

  // the view threw. calls onError once, and creates the nearest error view in place of a page or a layout
  // the view stays until the error view replaces it, or the next page creates it again
  errored(error) {
    if (!this.failed) {
      this.failed = true;
      this.router.onError(error, this.context);
      if (!this.isDestroyed && this.slot === 'default' && !['error', 'loading'].includes(this.context?.page?.status)) {
        this.router.showErrorView(this, error);
      }
    }
  }

  // true for a failed view or the error view standing in for one, so the next page re-creates it
  // the error view cannot set failed itself, since layouts hide any slot whose view has failed
  get retry() {
    return Boolean(this.failed || this.error);
  }

  /*******************************
               Slots
  *******************************/

  // the layout whose slot this view fills. a named slot goes to the nearest layout above whose route gives
  // it a view, else the nearest whose route names it, else the nearest layout. with no layout above, the router
  findLayout() {
    const { ancestors, parent, slot } = this;
    return ancestors.find(({ route }) => route.slots[slot])
      ?? ancestors.find(({ route }) => slot in route.slots)
      ?? parent
      ?? this.router;
  }
}

// the view for an app with no framework: a function of its context returning markup or a node, or an
// array of either. a layout writes <slot> where the views below it go, and the router's root view has the
// element at `mount` as its default slot. nothing is created ahead of a slot: a view renders when its
// layout fills the slot with it. no framework is between it and the document, so it calls rendered,
// destroyed and errored itself
export class DomView extends View {
  static updatesInPlace = false;

  // calls the view's function with its context, and inserts what it returns in target, before the anchor
  render(target, anchor) {
    const { view, context } = this;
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

  // markup cannot be updated in place, so the view is destroyed and created again. returns the new view,
  // and its route creates again what was inside the old one. the control that had the focus, found again
  // by its id, gets it back with its selection
  update(context) {
    const { router, view, placement } = this;
    const active = document.activeElement;
    const focused = this.nodes.some((node) => node.contains(active)) ? active : null;
    const selection = focused?.selectionStart != null && [focused.selectionStart, focused.selectionEnd];
    router.destroyView({ viewInstance: this });
    const next = router.createView({ view, placement, context });
    const again = focused?.id && document.getElementById(focused.id);
    if (again) {
      again.focus();
      if (selection) {
        again.setSelectionRange(...selection);
      }
    }
    return next;
  }

  // no framework has a component to destroy first, so destroyed is called at once, and the view's layout
  // removes its nodes
  destroy() {
    if (this.isRendered) {
      this.destroyed();
    }
  }

  /*******************************
               Slots
  *******************************/

  // plain DOM's rule: the default slot is the nearest layout's, and a named slot goes to the nearest layout
  // above that wrote a <slot> for it
  findLayout() {
    const { ancestors, parent, slot } = this;
    const layout = slot === 'default' ? parent : ancestors.find((above) => above.findSlotElement(slot));
    return layout ?? this.router;
  }

  // on a layout, or on the router's root view: renders a view where the slot is, between two anchors that
  // bound the view's nodes. a <slot>'s own children are its fallback, removed while a view fills it
  fillSlot(name, view) {
    const { mount } = this.router.config;
    const isAtMount = this === this.router.rootView && name === 'default';
    // `mount: false` leaves plain DOM nowhere to render
    if (isAtMount && mount === false) {
      return;
    }
    const target = isAtMount ? (isString(mount) ? document.querySelector(mount) : mount) : this.findSlotElement(name);
    if (!target) {
      throw new Error(
        isAtMount
          ? `view: nothing on the page matches the mount '${mount}'`
          : `view: no layout above has a slot${name === 'default' ? '' : ` named '${name}'`}`,
      );
    }
    // a server rendered the page: what is in the slot is the view's, and hydrate() kept the slot's fallback
    const isHydrating = this.router.raw.hydrating?.dom;
    // the element whose shadow root has the <slot> takes the views of all its slots as children
    const isInShadow = !isAtMount && target.localName !== 'slot';
    view.target = target;
    try {
      if (target.localName === 'slot') {
        view.fallback = isHydrating ? (target._fb ?? []) : [...target.childNodes];
        delete target._fb;
        if (!isHydrating) {
          target.replaceChildren();
        }
      }
      // anchors are empty text nodes, which take no space and serialize to nothing
      // in a shadow host they are comments, since any text fills the default slot and hides its fallback
      const makeAnchor = () => isInShadow ? document.createComment('') : document.createTextNode('');
      view.startAnchor = target.insertBefore(makeAnchor(), !isHydrating && view.parent ? null : target.firstChild);
      view.endAnchor = makeAnchor();
      isHydrating ? target.append(view.endAnchor) : view.startAnchor.after(view.endAnchor);
      if (!isHydrating) {
        view.render(target, view.endAnchor);
      }
      // a shadow host projects its children by their slot attribute, so the view's elements carry it
      if (isInShadow) {
        for (const node of view.nodes) {
          if (node.nodeType === Node.ELEMENT_NODE) {
            name === 'default' ? node.removeAttribute('slot') : node.setAttribute('slot', name);
          }
        }
      }
    }
    catch (error) {
      // the view threw: what it inserted is removed, and the slot shows its fallback again
      this.emptySlot(name, view);
      view.errored(error);
      return;
    }
    view.rendered();
  }

  // on a layout, or on the router's root view: removes a view's nodes and anchors, and puts the fallback
  // back in the <slot>
  emptySlot(name, view) {
    for (const node of [...view.nodes, view.startAnchor, view.endAnchor]) {
      node?.remove();
    }
    // a shadow host shows its own fallback once it is empty, so nothing is appended there
    if (view.fallback) {
      view.target.append(...view.fallback);
      view.fallback = null;
    }
  }

  // where a view in one of this layout's slots goes: the <slot> the layout wrote, among its own nodes, or the
  // node whose shadow root has it, which projects the node's children by their slot attribute
  findSlotElement(name) {
    for (const node of this.nodes) {
      // asked for only where a layout has elements, since a server has no CSS
      const selector = name === 'default' ? 'slot:not([name])' : `slot[name="${CSS.escape(name)}"]`;
      const isInShadow = !!node.shadowRoot?.querySelector(selector);
      const found = isInShadow || node.matches?.(selector) ? node : node.querySelector?.(selector);
      if (found) {
        return found;
      }
    }
  }

  // the nodes this view rendered, which are the ones between its anchors
  get nodes() {
    const nodes = [];
    for (let node = this.startAnchor?.nextSibling; node && node !== this.endAnchor; node = node.nextSibling) {
      nodes.push(node);
    }
    return nodes;
  }
}
