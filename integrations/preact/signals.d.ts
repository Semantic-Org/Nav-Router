import type { AnyRoutes, RouterOptions, RoutesOf } from 'nav-router';
import { ReactiveRouter } from 'nav-router/reactive';

import { PreactView } from './index.js';

export * from './index.js';

/** A view that renders a Preact component with live signal-backed context props. */
export class SignalsView extends PreactView {}

/**
 * The router for a Preact app using `@preact/signals`. Its state and route data are live, so
 * components, signals and effects reading them update in place without `useRouter`.
 *
 * @see {@link https://navrouter.dev/api/preact/ Preact Documentation}
 */
export class SignalsRouter<Routes = AnyRoutes> extends ReactiveRouter<Routes> {}

/**
 * Creates a signal-backed router whose views are Preact components. The routes are read as they
 * are written, so `href()` and `navigate()` take only names that exist, with the right args.
 *
 * @see {@link https://navrouter.dev/api/preact/ Preact Documentation}
 */
export function router<const Tree, const Written>(
  options?: RouterOptions<Tree, Written>,
): SignalsRouter<RoutesOf<Tree, Written>>;

export { router as signalsRouter };
