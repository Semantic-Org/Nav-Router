import type {} from 'nav-router';

declare module 'nav-router' {
  interface Router<Routes> {
    /**
     * Loads a route's views ahead of a navigation to it. `target` is a route of this router by
     * name, a `Route`, or a URL written out. `args` are that route's params.
     *
     * The imported `preload()` checks the args against the route. This one checks the name alone.
     *
     * @see {@link https://navrouter.dev/plugins/preload-intent/ preload-intent Documentation}
     */
    preload(target: Parameters<Router<Routes>['href']>[0], args?: Record<string, unknown>): Promise<void>;
  }
}

export {};
