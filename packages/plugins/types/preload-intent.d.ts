import type {} from 'nav-router';

export { preload } from './helpers/preload.js';

declare module 'nav-router' {
  interface Router<Routes> {
    /**
     * Loads a route's lazy views ahead of a navigation to it.
     *
     * The imported `preload()` checks the args against the route. This one checks the name alone.
     *
     * @param target - A route of this router by name, a `Route`, or a URL written out
     * @param args - That route's params
     *
     * @example
     * ```ts
     * row.addEventListener('pointerenter', () => app.preload('member', { org: 'acme', id: 42 }));
     * ```
     *
     * @see {@link https://navrouter.dev/plugins/preload-intent/#preload preload}
     */
    preload(target: Parameters<Router<Routes>['href']>[0], args?: Record<string, unknown>): Promise<void>;
  }
}
