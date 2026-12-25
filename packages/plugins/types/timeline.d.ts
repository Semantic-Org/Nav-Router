import type {} from 'nav-router';

declare module 'nav-router' {
  interface RouterSettings {
    /**
     * The name of this router's group of tracks in the DevTools Performance panel. `'router'` when left out.
     *
     * @see {@link https://navrouter.dev/plugins/timeline/ timeline Documentation}
     */
    timelineGroup?: string;
  }
}

export {};
