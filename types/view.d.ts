import type { ViewContextWith } from './route-options.js';
import type { Router } from './router.js';

/** Where a view attaches: the rendered layout above it, and a slot name, absent for the default slot. */
export interface Placement {
  parent: View | null;
  slot: string | undefined;
}

/**
 * A view on the page, with a three-part life: created in its slot, updated with its context, destroyed.
 * It renders nothing itself. A kind extends it and writes `create`, `update` and `destroy`.
 *
 * @see {@link https://navrouter.dev/api/view/ View Documentation}
 */
export class View {
  constructor(options: { router: Router<any>; view: unknown; placement: Placement });

  router: Router<any>;
  view: unknown;
  placement: Placement;
  parent: View | null;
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

  /** How a view is handed its place: between two anchors, or in an element of its own. */
  static place: 'anchor' | 'element';
  /** Mounts the component. */
  create(options: { view: unknown; context: ViewContextWith; target: unknown; anchor: Node | undefined; element: unknown }): void;
  /** Gives the mounted component its new context. Returning a `View` replaces this one. */
  update(context: ViewContextWith): View | void;
  /** Unmounts it. A kind calls `super.destroy()` last. */
  destroy(): void;
  /** Where this view goes. A kind whose layouts take slots as props overrides it, and falls back to `super.findSlot()`. */
  findSlot(): unknown;
  /**
   * Hands a view that threw to `onError`, once, and leaves its place empty. A kind calls it from
   * whatever catches its framework's errors, and overrides it to take the view out of its own
   * tree, calling `super.fail(error)` first.
   */
  fail(error: unknown): void;
  /**
   * The layout this view goes in, when that layout is of the same kind. `null` when it is another
   * kind's or there is none, which leaves the place to the `<slot>` a DOM layout wrote.
   */
  findLayout(): this | null;
}

/** The view for an app with no framework: a function of its context returning markup or nodes. */
export class DomView extends View {}
