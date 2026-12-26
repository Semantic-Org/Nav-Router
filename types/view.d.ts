import type { ViewContextWith } from './route-options.js';
import type { Router } from './router.js';

/**
 * Where a view attaches: the rendered layout above it, and a slot name, absent for the default slot.
 *
 * @see {@link https://navrouter.dev/api/view/#properties Properties}
 */
export interface Placement {
  /** The rendered layout above, or `null` at the mount. */
  parent: View | null;
  /** The name of the slot the view fills, or `undefined` for the default slot. */
  slot: string | undefined;
}

/**
 * A view on the page, with a three-part life: created in its slot, updated with its context, destroyed.
 * It renders nothing itself. A kind extends it and writes `create`, `update` and `destroy`.
 *
 * @example
 * ```js
 * class MyView extends View {
 *   create({ view, context, target, anchor }) { this.unmount = mount(view, context, target, anchor); }
 *   update(context) { this.setProps(context); }
 *   destroy() { this.unmount(); super.destroy(); }
 * }
 * ```
 *
 * @see {@link https://navrouter.dev/api/view/ View Documentation}
 */
export class View {
  /**
   * Creates the view for one place on the page. The router calls it, and an integration does not.
   *
   * @param options - The router, the view as its route gave it, and where it attaches
   *
   * @see {@link https://navrouter.dev/api/view/#view View}
   */
  constructor(options: { router: Router<any>; view: unknown; placement: Placement });

  /** The router the view belongs to. */
  router: Router<any>;
  /** The view as its route gave it: a component, a function, markup or a node. */
  view: unknown;
  /** Where the view attaches. */
  placement: Placement;
  /** The rendered layout above, or `null` at the mount. */
  parent: View | null;
  /** The name of the slot the view fills, or `undefined` for the default slot. */
  slot: string | undefined;
  /** The context the view was last given. */
  context: ViewContextWith;
  /** True once the view, or a layout above it, has thrown. A kind shows nothing for it. */
  failed?: boolean;
  /** The views this one hangs inside, nearest first. */
  readonly ancestors: View[];
  /** What this view rendered. */
  readonly nodes: Node[];

  /*
    The extension points: what a kind of view overrides, and the one method it calls. Every other
    member of the class may change in any release.
  */

  /** An extension point: how a view is handed its place, between two anchors or in an element of its own. */
  static place: 'anchor' | 'element';
  /**
   * An extension point: mounts the component.
   *
   * @param options - The `view` to mount, the `context` to give it, and the `target` to mount it in, before `anchor` when `place` is `'anchor'`. `element` is `target` by another name
   *
   * @see {@link https://navrouter.dev/api/view/#create create}
   */
  create(options: { view: unknown; context: ViewContextWith; target: unknown; anchor: Node | undefined; element: unknown }): void;
  /**
   * An extension point: gives the mounted component its new context. Returning a `View` replaces this one.
   *
   * @param context - The context to render with now
   *
   * @see {@link https://navrouter.dev/api/view/#update update}
   */
  update(context: ViewContextWith): View | void;
  /**
   * An extension point: unmounts the component. A kind calls `super.destroy()` last.
   *
   * @see {@link https://navrouter.dev/api/view/#destroy destroy}
   */
  destroy(): void;
  /**
   * An extension point: where this view goes. A kind whose layouts take slots as props overrides
   * it, and falls back to `super.findSlot()`.
   *
   * @see {@link https://navrouter.dev/api/view/#findslot findSlot}
   */
  findSlot(): unknown;
  /**
   * An extension point. Hands a view that threw to `onError`, once, and leaves its place empty.
   * A kind calls it from whatever catches its framework's errors, and overrides it to take the
   * view out of its own tree, calling `super.fail(error)` first.
   *
   * @param error - What the view threw
   *
   * @see {@link https://navrouter.dev/guides/writing-an-integration/#views Views}
   */
  fail(error: unknown): void;
}

/**
 * The view for a framework whose layouts take their slots as props. An integration extends it.
 *
 * @see {@link https://navrouter.dev/guides/writing-an-integration/#views Views}
 */
export class ComponentView extends View {
  /**
   * The layout this view goes in: for a named slot, the nearest one that has a place for it. `null`
   * when that layout is another kind's or there is none, which leaves the place to the `<slot>` a DOM
   * layout wrote. A kind calls it from `findSlot()`.
   *
   * @see {@link https://navrouter.dev/guides/writing-an-integration/#views Views}
   */
  findLayout(): this | null;
  /**
   * Notes that this layout has a place for a slot. A kind calls it when the layout reads a slot that
   * nothing fills there, and the view of a page below that fills it moves here.
   *
   * @param slot - The name the layout read
   *
   * @see {@link https://navrouter.dev/guides/writing-an-integration/#views Views}
   */
  noteSlot(slot: string | symbol): void;
}

/**
 * The view for an app with no framework: markup, a node, or a function of its context returning
 * either. A layout places the routes below it with `<slot>`.
 *
 * @example
 * ```ts
 * router({
 *   layout: () => '<nav><a href="/">Home</a></nav><main><slot></slot></main>',
 *   index: { view: () => '<h1>Home</h1>' },
 * });
 * ```
 *
 * @see {@link https://navrouter.dev/api/view/#domview DomView}
 */
export class DomView extends View {}
