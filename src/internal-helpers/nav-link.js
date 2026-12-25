// what a link by route name says for itself: its address, and aria-current. 'page' on the page it leads to, 'true' on
// the pages of a section it leads to. each package's NavLink puts this on its <a>, and hands over the rest of its props
// too, for src/development/nav-link.js, which package.json swaps in for this file under the development condition
export const navLinkProps = (router, to, args) => {
  // no app yet, or one that has stopped
  if (!router) {
    return {};
  }
  const { current } = router;
  const href = router.href(to, args);
  let route = router.routesByName.get(to) ?? router.routeFor(to);
  let values = args;
  if (!route) {
    // a path is the page it leads to, with its params and the query keys written in it
    const matched = router.match(href);
    ({ route } = matched ?? {});
    values = { ...matched?.params };
    for (const key of new URL(href, 'http://localhost').searchParams.keys()) {
      values[key] = matched?.query[key];
    }
  }
  const isActive = route && current?.routes.includes(route) && (!values || router.argsMatch(route, values));
  const isPage = current?.route === (route?.indexRoute ?? route);
  return { href, 'aria-current': isActive ? (isPage ? 'page' : 'true') : undefined };
};
