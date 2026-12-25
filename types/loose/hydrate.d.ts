// the hydrate entry for TypeScript older than 5.9. see loose/index.d.ts for why these read nothing
import type { Router } from './index.js';

export interface HydrateOptions {
  data?: Record<string, any>;
  url?: string | URL;
  mount?: false;
}

export function hydrate<AppRouter extends Router>(
  router: AppRouter,
  options?: HydrateOptions,
): Promise<AppRouter>;
