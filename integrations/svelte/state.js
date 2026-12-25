// what a router's top view goes in while a RouterView shows it, in an app that has its own mount
// null once the RouterView was taken away
export const places = new WeakMap();

// post-flush cleanup tasks (leaving-view clears and boundary resets) run inside the outermost batch
export const after = [];
