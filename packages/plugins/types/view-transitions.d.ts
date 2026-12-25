import type {} from 'nav-router';

declare module 'nav-router' {
  interface RouterSettings {
    /**
     * How a navigation waits for its view transition.
     *
     * @example
     * ```ts
     * router({ viewTransitions: { waitFor: 'updateCallbackDone' }, routes });
     * ```
     *
     * @see {@link https://navrouter.dev/plugins/view-transitions/#settings Settings}
     */
    viewTransitions?: {
      /**
       * When the navigation is done. `'finished'`, the default, holds the browser's scroll and
       * focus reset until the animation ends. `'updateCallbackDone'` lets them run as soon as the
       * new page has rendered.
       */
      waitFor?: 'finished' | 'updateCallbackDone';
    };
  }
}

export {};
