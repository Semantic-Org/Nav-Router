import { href, isActive, isCurrent } from '@nav-router/solid';
import { omit } from 'solid-js';

// an <a> that says where you are: aria-current is 'page' on its own page and 'true' on the pages inside it
export const NavLink = (props) => {
  const rest = omit(props, 'to', 'args');
  const current = () => (isCurrent(props.to, props.args) ? 'page' : isActive(props.to, props.args) && 'true');
  return <a href={href(props.to, props.args)} aria-current={current() || undefined} {...rest} />;
};
