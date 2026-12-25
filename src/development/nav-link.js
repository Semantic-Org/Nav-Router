import { navLinkProps as readLink } from '../internal-helpers/nav-link.js';
import { isObject } from '../internal-helpers/utils.js';
import { warnOnce } from './warn-once.js';

// a view has `params` and `query`, so people write them on a link as well. there they'd be attributes of the <a>, and
// nothing would say why the link leads elsewhere
export const navLinkProps = (router, to, args, rest) => {
  for (const name of ['params', 'query']) {
    if (isObject(rest?.[name])) {
      warnOnce(
        `NavLink to '${
          to?.name ?? to
        }': it has no \`${name}\` prop, so the link was made without what is in it. Pass path params and query values together as \`args\``,
      );
    }
  }
  return readLink(router, to, args);
};
