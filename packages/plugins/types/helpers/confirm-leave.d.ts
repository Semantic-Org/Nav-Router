import type { Match, Page, Router } from 'nav-router';

/**
 * What a `confirmLeave()` guard, a route's `canLeave` and the `confirm` setting are told about
 * the navigation that would leave the page.
 *
 * @see {@link https://navrouter.dev/plugins/confirm-leave/#confirmleave confirmLeave}
 */
export interface LeaveContext {
  /** The router. */
  router: Router<any>;
  /** The page being left. */
  from: Page | null;
  /**
   * Where the navigation leads: the match, or the URL alone when no route matches it or the link
   * leaves the app. `null` when the tab is closing.
   */
  destination: Match | { url: string | null; route?: undefined } | null;
  /** `'unload'` when the tab is closing or the document is reloaded by the browser. */
  navigationType: 'push' | 'replace' | 'reload' | 'traverse' | 'unload';
  /** The browser's event: a `NavigateEvent`, or a `BeforeUnloadEvent` when the tab is closing. */
  event: unknown;
}

/**
 * What a `confirmLeave()` guard answers. `false` keeps the page. A message asks the user, through
 * the `confirm` setting. Anything else lets the navigation go. A promise is waited for, except
 * when the tab is closing, where the browser takes only an answer given at once.
 *
 * @see {@link https://navrouter.dev/plugins/confirm-leave/#confirmleave confirmLeave}
 */
export type LeaveAnswer = boolean | string | undefined | Promise<boolean | string | undefined>;

/**
 * A check run before the page is left: what `confirmLeave()` is given.
 *
 * @example
 * ```ts
 * const unsaved: LeaveGuard = ({ from }) => (form.dirty ? `Leave ${from?.title} without saving?` : true);
 * ```
 *
 * @see {@link https://navrouter.dev/plugins/confirm-leave/#confirmleave confirmLeave}
 */
export type LeaveGuard = (context: LeaveContext) => LeaveAnswer;

/**
 * Confirms before leaving: holds the page until `guard` lets it go, on link clicks, Back and
 * Forward, links out of the app, and tab close. Returns a function that takes the guard away again.
 *
 * @param guard - Called before the page is left. `false` keeps the page, and a message asks the user
 * @param options - `signal` takes the guard away when it aborts
 *
 * @example
 * ```ts
 * import { confirmLeave } from '@nav-router/plugins/confirm-leave';
 *
 * const release = confirmLeave(() => (form.dirty ? 'Discard your changes?' : true));
 * form.addEventListener('submit', release);
 * ```
 *
 * @see {@link https://navrouter.dev/plugins/confirm-leave/#confirmleave confirmLeave}
 */
export function confirmLeave(guard: LeaveGuard, options?: { signal?: AbortSignal }): () => void;
