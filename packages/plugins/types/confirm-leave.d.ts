import type { Route } from 'nav-router';

import type { LeaveAnswer, LeaveContext, LeaveGuard } from './helpers/confirm-leave.js';

export { confirmLeave, type LeaveAnswer, type LeaveContext, type LeaveGuard } from './helpers/confirm-leave.js';

declare module 'nav-router' {
  interface RouterSettings {
    /**
     * Asks the user when a `confirmLeave()` guard or a `canLeave` answers with a message, and says
     * whether to go on. `window.confirm` when left out. Return a promise to ask with a dialog of
     * your own.
     *
     * @example
     * ```ts
     * router({
     *   confirm: (message) => openDialog({ title: message, confirm: 'Leave', cancel: 'Stay' }),
     *   routes,
     * });
     * ```
     *
     * @see {@link https://navrouter.dev/plugins/confirm-leave/#settings Settings}
     */
    confirm?: (message: string, context: LeaveContext) => boolean | Promise<boolean>;
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface Router<Routes> {
    /**
     * Confirms before leaving: holds the page until `guard` lets it go, on link clicks, Back and
     * Forward, links out of the app, and tab close. Returns a function that takes the guard away again.
     *
     * @param guard - Called before the page is left. `false` keeps the page, and a message asks the user
     * @param options - `signal` takes the guard away when it aborts
     *
     * @example
     * ```ts
     * const release = app.confirmLeave(() => (form.dirty ? 'Discard your changes?' : true));
     * ```
     *
     * @see {@link https://navrouter.dev/plugins/confirm-leave/#confirmleave confirmLeave}
     */
    confirmLeave(guard: LeaveGuard, options?: { signal?: AbortSignal }): () => void;
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface RouteExtensions<Context> {
    /**
     * Checked when the route leaves the page, when its params or declared query keys change, and
     * when the document is left. `false` keeps the page, a message asks the user, and anything
     * else lets the navigation go.
     *
     * @example
     * ```ts
     * { name: 'draft', path: '/drafts/:id', canLeave: () => (hasUnsavedDraft() ? 'Leave without saving?' : true), view: DraftEditor }
     * ```
     *
     * @see {@link https://navrouter.dev/plugins/confirm-leave/#route-options Route options}
     */
    canLeave?: boolean | string | ((context: LeaveContext & { route: Route }) => LeaveAnswer);
  }
}
