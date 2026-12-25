import { createRequire } from 'node:module';

import { resolvePage } from 'nav-router/server';
import { generateHydrationScript, renderToStringAsync } from 'solid-js/web';

import { holdPlace, places } from './places.js';

export { withRouter } from 'nav-router/server';

// solid 1.9.15 and before can leave text of a page on screen that a guard refuses in the browser
const assertVersion = () => {
  let version;
  try {
    version = createRequire(import.meta.url)('solid-js/package.json').version;
  }
  // bundled into one file, there is no package to ask
  catch {
    return;
  }
  const [major, minor, patch] = version.split('.').map((part) => parseInt(part, 10));
  if (major === 1 && (minor < 9 || (minor === 9 && patch < 16))) {
    throw new Error(`renderPage: Solid 1 on a server needs solid-js 1.9.16 or later, and this is ${version}`);
  }
};

export const renderPage = async (url, createRouter, { shell } = {}) => {
  assertVersion();
  const page = await resolvePage(url, createRouter, {
    prepare: holdPlace,
    render(router) {
      const place = places.get(router);
      Object.assign(place, { page: router.page, user: router.user });
      // waits for what a <Suspense> on the page waits for
      return renderToStringAsync(() => (shell ? shell(router) : place.get()?.render()));
    },
  });
  return {
    ...page,
    // with no data for its routes the browser renders the page new, since solid wouldn't compare it with an error view
    data: page.status === 500 ? {} : page.data,
    head: page.location ? '' : generateHydrationScript(),
  };
};
