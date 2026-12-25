import type { LeaveAnswer, LeaveContext, LeaveGuard, Route } from 'nav-router';

declare module 'nav-router' {
  interface RouterSettings {
    /**
     * Asks the user when a leave guard answers with a message, and says whether to go on.
     * `window.confirm` when left out. Return a promise to ask with a dialog of your own.
     *
     * @see {@link https://navrouter.dev/plugins/confirm-leave/#custom-confirm-ui confirm-leave Documentation}
     */
    confirm?: (message: string, context: LeaveContext) => boolean | Promise<boolean>;
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface Router<Routes> {
    /**
     * Holds the page until `guard` lets it go: on link clicks, Back and Forward, links out of the
     * app, and tab close. Returns a function that takes the guard away again.
     *
     * @see {@link https://navrouter.dev/plugins/confirm-leave/ confirm-leave Documentation}
     */
    confirmLeave(guard: LeaveGuard, options?: { signal?: AbortSignal }): () => void;
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface RouteExtensions<Context> {
    /**
     * Checked when the route is left, when its params or declared query keys change, and when the
     * document is left. `false` refuses, a message asks the user, anything else lets it go.
     */
    canLeave?: boolean | string | ((context: LeaveContext & { route: Route }) => LeaveAnswer);
  }
}

export {};
