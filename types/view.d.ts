import type { ViewContextWith } from './route-options.js';
import type { Router } from './router.js';

/**
 * Where a view goes: the layout view above it, and a slot name, absent for the default slot.
 *
 * @see {@link https://navrouter.dev/api/view/#properties Properties}
 */
export interface Placement {
  /** The layout view above, or `null` when there is none. */
  parent: View | null;
  /** The name of the slot the view fills, or `undefined` for the default slot. */
  slot: string | undefined;
}

/**
 * A view on the page, and the contract between the router and a kind of view. The router calls
 * `create`, `update` and `destroy`, and on a layout `fillSlot` and `emptySlot`. A kind calls
 * `rendered`, `destroyed` and `errored`, and `router.rendered()` after each render. `View` renders
 * nothing itself: a kind extends it for its framework.
 *
 * @example
 * ```js
 * class MyView extends View {
 *   fills = {};
 *   create({ view, context }) { this.component = createComponent(view, context); }
 *   update(context) { this.component.setProps(context); }
 *   destroy() { this.component.destroy(); }
 *   fillSlot(name, view) { (this.fills[name] ??= []).push(view); }
 *   emptySlot(name, view) { this.fills[name] = this.fills[name].filter((other) => other !== view); }
 * }
 * ```
 *
 * @see {@link https://navrouter.dev/api/view/ View Documentation}
 */
export class View {
  /**
   * Creates the view. The router calls it, and an integration does not.
   *
   * @param options - The router, the view as its route gave it, and where it goes
   *
   * @see {@link https://navrouter.dev/api/view/#view View}
   */
  constructor(options: { router: Router<any>; view: unknown; placement: Placement });

  /** The router the view belongs to. */
  router: Router<any>;
  /** The view as its route gave it: a component, a function, markup or a node. The router's root view has none. */
  view: unknown;
  /** Where the view goes. */
  placement: Placement;
  /** The layout view above, or `null` when there is none. */
  parent: View | null;
  /** The name of the slot the view fills. The page's slot is `'default'`. */
  slot: string;
  /** The context the view was last given. */
  context: ViewContextWith;
  /** True once the view, or a layout above it, has thrown. A kind shows nothing for it. */
  failed?: boolean;
  /** The views this one hangs inside, nearest first. */
  readonly ancestors: View[];
  /** How many places the view is rendered in: `undefined` before the first, `0` after the last was destroyed. */
  renderCount: number | undefined;
  /** Whether the view is rendered in at least one place. */
  readonly isRendered: boolean;

  /*
    The extension points: what a kind of view overrides, and the methods it calls. Every other
    member of the class may change in any release.
  */

  /**
   * An extension point: `false` for a kind that cannot be updated in place, so an update creates it
   * again. The router updates such a view only when it has to, and any other on every navigation.
   */
  static updatesInPlace: boolean;
  /**
   * An extension point: creates the view. Nothing is in a slot yet.
   *
   * @param options - The `view` to create and the `context` to give it
   *
   * @see {@link https://navrouter.dev/api/view/#create create}
   */
  create(options: { view: unknown; context: ViewContextWith }): void;
  /**
   * An extension point: passes a new context to a view that is kept. Returning a `View` replaces this one.
   *
   * @param context - The context to render with now
   *
   * @see {@link https://navrouter.dev/api/view/#update update}
   */
  update(context: ViewContextWith): View | void;
  /**
   * An extension point: ends the view. A kind calls `destroyed()` once its framework has destroyed
   * the view's component, and the router removes the view from its slot then.
   *
   * @see {@link https://navrouter.dev/api/view/#destroy destroy}
   */
  destroy(): void;
  /**
   * An extension point, called on a layout: adds a view to one of its slots.
   *
   * @param name - The slot's name. The page's slot is `'default'`
   * @param view - The view that fills it
   *
   * @see {@link https://navrouter.dev/guides/writing-an-integration/#views Views}
   */
  fillSlot(name: string, view: View): void;
  /**
   * An extension point, called on a layout: removes a view from one of its slots.
   *
   * @param name - The slot's name
   * @param view - The view to remove
   *
   * @see {@link https://navrouter.dev/guides/writing-an-integration/#views Views}
   */
  emptySlot(name: string, view: View): void;
  /**
   * A kind calls it when its framework has rendered the view.
   *
   * @see {@link https://navrouter.dev/guides/writing-an-integration/#views Views}
   */
  rendered(): void;
  /**
   * A kind calls it when its framework has destroyed the view's component, whether the router
   * destroyed the view or its layout stopped rendering it.
   *
   * @see {@link https://navrouter.dev/guides/writing-an-integration/#views Views}
   */
  destroyed(): void;
  /**
   * A kind calls it when the view threw, from whatever catches its framework's errors. It calls
   * `onError` once, and the nearest error view replaces a page or a layout.
   *
   * @param error - What the view threw
   *
   * @see {@link https://navrouter.dev/guides/writing-an-integration/#views Views}
   */
  errored(error: unknown): void;
  /**
   * The layout whose slot this view fills, or the router when no layout is above it. A named slot
   * goes to the nearest layout above whose route gives it a view, else the nearest whose route
   * names it, else the nearest layout.
   *
   * @see {@link https://navrouter.dev/guides/writing-an-integration/#views Views}
   */
  findLayout(): View | Router<any>;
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
export class DomView extends View {
  /** What this view rendered. */
  readonly nodes: Node[];
}
