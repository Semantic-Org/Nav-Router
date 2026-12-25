import { resolvePage } from 'nav-router/server';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';

import { makePlace, places, rendering, Root } from './internal.js';

export { withRouter } from 'nav-router/server';

// renders the place on a server, where react has no error boundaries. a view that threw fails as it would
// in a browser, or if that one had failed already, the layout around it, and the page renders again
const renderPlace = async (router, render) => {
  const place = places.get(router);
  for (;;) {
    rendering.view = null;
    try {
      return render(createElement(Root, { view: place }));
    }
    catch (error) {
      let { view } = rendering;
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
      // the place itself is in no route
      if (!view?.route) {
        throw error;
      }
      view.fail(error);
      await router.failing;
    }
  }
};

// renders one request's page with a router of its own. shell is for an app with a RouterView: a function
// of the router that returns the whole app around it
export const renderPage = (url, createApp, { shell } = {}) =>
  resolvePage(url, createApp, {
    prepare: makePlace,
    render: (router) => renderPlace(router, (page) => renderToString(shell ? shell(router) : page)),
  });
