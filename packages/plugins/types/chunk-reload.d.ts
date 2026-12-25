import type {} from 'nav-router';

declare module 'nav-router' {
  interface RouterSettings {
    /**
     * How a view that fails to load after a deploy is recovered: the document is loaded again, once.
     *
     * @see {@link https://navrouter.dev/plugins/chunk-reload/ chunk-reload Documentation}
     */
    chunkReload?: {
      /** The `sessionStorage` key that remembers the last URL reloaded, so a failure that repeats does not loop. */
      storageKey?: string;
      /** Loads the document at `url`. It has to be a full document load: the router has stopped listening. */
      reload?: (url: string) => void;
    };
  }
}

export {};
