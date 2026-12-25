import { resolvePage } from 'nav-router/server';
import { createElement } from 'react';
import * as Server from 'react-dom/server';

import { makePlace, places, rendering, Root } from './internal.js';

export { withRouter } from 'nav-router/server';

// the views of a router that began to render and haven't come to their end, the innermost last. one that
// threw never does. a component that waits for something does, and so does a view with a <Suspense> of its
// own around what threw, which react leaves to the browser
const open = new WeakMap();
rendering.begin = (view) => open.get(view.router)?.push(view);
rendering.End = ({ view }) => {
  const views = open.get(view.router);
  views?.splice(views.lastIndexOf(view), 1);
  return null;
};

// what threw in a page that react rendered all the same, since a <Suspense> above it sent its fallback.
// renderToString() says nothing of that, so the page is rendered once more where react tells of its errors
const findError = (tree, views, options) =>
  new Promise((resolve) => {
    const onError = (error) => resolve({ error, view: views.at(-1) });
    if (Server.renderToPipeableStream) {
      const { abort } = Server.renderToPipeableStream(tree, {
        ...options,
        onError,
        onShellReady() {
          resolve({});
          abort();
        },
        onShellError: onError,
      });
    }
    else {
      const controller = new AbortController();
      Server.renderToReadableStream(tree, { ...options, onError, signal: controller.signal }).then(() => {
        resolve({});
        controller.abort();
      }, onError);
    }
  });

// renders the place on a server, where react has no error boundaries. a view that threw fails as it would
// in a browser, or if that one had failed already, the layout around it, and the page renders again
const renderPlace = async (router, render, options) => {
  const place = places.get(router);
  const views = [];
  open.set(router, views);
  const makeTree = () => render(createElement(Root, { view: place }));
  for (;;) {
    views.length = 0;
    let html;
    let failed;
    try {
      html = Server.renderToString(makeTree(), options);
      if (views.length) {
        views.length = 0;
        failed = await findError(makeTree(), views, options);
      }
    }
    catch (error) {
      failed = { error, view: views.at(-1) };
      // an error of the app's own, around the RouterView, is no view's
      const { fills } = place;
      place.fills = {};
      try {
        Server.renderToString(render(null), options);
      }
      finally {
        place.fills = fills;
      }
    }
    let view = failed?.view;
    while (view?.failed) {
      view = view.parent;
    }
    // the place itself is in no route
    if (!view?.route) {
      if (html === undefined) {
        throw failed.error;
      }
      return html;
    }
    view.fail(failed.error);
    await router.failing;
  }
};

// renders one request's page with a router of its own. shell is for an app with a RouterView: a function
// of the router that returns the whole app around it. identifierPrefix is react's, the same as hydrate() is given
export const renderPage = (url, createApp, { shell, identifierPrefix } = {}) =>
  resolvePage(url, createApp, {
    prepare: makePlace,
    render: (router) => renderPlace(router, (page) => shell ? shell(router) : page, { identifierPrefix }),
  });
