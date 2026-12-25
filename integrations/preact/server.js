import { resolvePage } from 'nav-router/server';
import { h, options } from 'preact';
import { renderToString } from 'preact-render-to-string';

import { last, makePlace, Outlet, places } from './internal.js';

export { withRouter } from 'nav-router/server';

// options.errorBoundaries is process-wide, so turn it off only for one synchronous renderToString call
const renderSync = (tree) => {
  const prev = options.errorBoundaries;
  options.errorBoundaries = false;
  try {
    return renderToString(tree);
  }
  finally {
    options.errorBoundaries = prev;
  }
};

// renders the place on a server, where preact has no error boundaries. a view that threw fails as it
// would in a browser, or if that one had failed already, the layout around it, and the page renders again
const renderPlace = async (router, failed, render) => {
  const place = places.get(router);
  for (;;) {
    last.view = null;
    try {
      return render(h(Outlet, { view: place }));
    }
    catch (error) {
      let { view } = last;
      while (view?.failed) {
        view = view.parent;
      }
      // an error of the app's own, around the RouterView, is no view's
      const { fills } = place;
      place.fills = {};
      try {
        render(null);
      }
      finally {
        place.fills = fills;
      }
      if (!view?.route) {
        throw error;
      }
      failed.add(view.route.id);
      view.fail(error);
      await router.failing;
    }
  }
};

// renders one request's page with a router of its own. shell is for an app with a RouterView: a function
// of the router that returns the whole app around it
export const renderPage = async (url, createApp, { shell } = {}) => {
  const failed = new Set();
  const page = await resolvePage(url, createApp, {
    prepare: makePlace,
    render: (router) => renderPlace(router, failed, (tree) => renderSync(shell ? shell(router) : tree)),
  });
  for (const id of failed) {
    delete page.data[id];
  }
  return page;
};
