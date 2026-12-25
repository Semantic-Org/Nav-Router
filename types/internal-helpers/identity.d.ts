/** Marks a `Route`, so `instanceof Route` holds across bundles and frames. */
export const IS_ROUTE: unique symbol;
/** Marks a `Router`. */
export const IS_ROUTER: unique symbol;
/** Marks a `Navigator`. */
export const IS_NAVIGATOR: unique symbol;
/** Marks a thunk made by `lazy()`. */
export const IS_LAZY: unique symbol;
