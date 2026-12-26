import type {} from 'nav-router';

declare module 'nav-router' {
  interface RouterSettings {
    /**
     * How a navigation waits for its view transition.
     *
     * @example
     * ```ts
     * router({ viewTransitions: { waitFor: 'finished' }, routes });
     * ```
     *
     * @see {@link https://navrouter.dev/plugins/view-transitions/#settings Settings}
     */
    viewTransitions?: {
      /**
       * When the navigation is done. `'updateCallbackDone'`, the default, lets the browser's scroll
       * and focus reset run as soon as the new page has rendered. `'finished'` holds them until the
       * animation ends.
       */
      waitFor?: 'updateCallbackDone' | 'finished';
    };
  }
}

export {};
