import { href, isActive, isCurrent, useRouter } from '@nav-router/preact';
import { createContext } from 'preact';
import { useContext } from 'preact/hooks';

import { signIn } from '../store.js';

export const ConsoleContext = createContext({ appName: 'Acme Console' });
export const useConsole = () => useContext(ConsoleContext);

// a link by route name: href builds it, and isActive or isCurrent is read through useRouter, so
// aria-current follows every navigation while the layout around it is kept
const Link = ({ route, args, under, children, ...rest }) => {
  const current = useRouter(() => (under ? isActive(route, args) : isCurrent(route, args)));
  return (
    <a href={href(route, args)} aria-current={current ? 'page' : undefined} {...rest}>
      {children}
    </a>
  );
};

export const RootLayout = ({ user, breadcrumbs, children }) => (
  <ConsoleContext.Provider value={{ appName: 'Acme Console' }}>
    <div class='shell'>
      <header class='top'>
        <a href='/' class='brand'>Acme Console</a>
        {breadcrumbs}
        <nav class='links' aria-label='Primary'>
          <Link route='home'>Overview</Link>
          <Link route='team' args={{ org: 'acme' }} under>Acme</Link>
          <Link route='team' args={{ org: 'globex' }} under>Globex</Link>
          <Link route='analytics' args={{ org: 'acme' }}>Analytics</Link>
          <Link route='settings' args={{ org: 'acme' }}>Settings</Link>
          <Link route='legacyDocs'>Old docs</Link>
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
