import { href, isActive, isCurrent, useRouter } from '@nav-router/preact';
import { createContext } from 'preact';
import { useContext } from 'preact/hooks';

import { signIn } from '../store.js';

export const ConsoleContext = createContext({ appName: 'Acme Console' });
export const useConsole = () => useContext(ConsoleContext);

// a link by route name: href builds it, and isCurrent or isActive is read through useRouter, so
// aria-current follows every navigation while the layout around it is kept
const NavLink = ({ to, args, under, children, ...rest }) => {
  const ariaCurrent = useRouter(() => isCurrent(to, args) ? 'page' : under && isActive(to, args) ? 'true' : undefined);
  return (
    <a href={href(to, args)} aria-current={ariaCurrent} {...rest}>
      {children}
    </a>
  );
};

export const RootLayout = ({ user, breadcrumbs, children }) => (
  <ConsoleContext.Provider value={{ appName: 'Acme Console' }}>
    <div class='shell'>
      <header class='top'>
        <a href={href('home')} class='brand'>Acme Console</a>
        {breadcrumbs}
        <nav class='links' aria-label='Primary'>
          <NavLink to='home'>Overview</NavLink>
          <NavLink to='team' args={{ org: 'acme' }} under>Acme</NavLink>
          <NavLink to='team' args={{ org: 'globex' }} under>Globex</NavLink>
          <NavLink to='analytics' args={{ org: 'acme' }}>Analytics</NavLink>
          <NavLink to='settings' args={{ org: 'acme' }}>Settings</NavLink>
          <NavLink to='legacyDocs'>Old docs</NavLink>
        </nav>
        <div class='who'>
          <span class='badge' data-role={user?.role ?? 'none'}>
            {user ? `${user.name} (${user.role})` : 'Signed out'}
          </span>
          <button
            type='button'
            onClick={() =>
              signIn(null)}
          >
            Out
          </button>
          <button type='button' onClick={() => signIn('member')}>Member</button>
          <button type='button' onClick={() => signIn('admin')}>Admin</button>
        </div>
      </header>
      <main class='body'>
        {children}
      </main>
    </div>
  </ConsoleContext.Provider>
);
