import { getRouter } from 'nav-router';
import { isDevelopment } from 'nav-router/internal/environment';

// the page's router, for a helper imported by itself
export const needRouter = (name) => {
  const router = getRouter();
  if (isDevelopment && !router) {
    throw new TypeError(
      `\`${name}()\` was called before a router started. Call \`start()\` first, or call it on your router, as in \`app.${name}()\``,
    );
  }
  return router;
};
