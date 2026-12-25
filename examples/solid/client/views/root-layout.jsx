import { NavLink } from '@nav-router/solid';

import { signIn } from '../store.js';

export const RootLayout = (props) => (
  <div class='shell'>
    <header class='top'>
      <a href='/' class='brand'>Acme Console</a>
      {props.breadcrumbs}
      <nav class='links' aria-label='Primary'>
        <NavLink to='home'>Overview</NavLink>
        <NavLink to='team' args={{ org: 'acme' }}>Acme</NavLink>
        <NavLink to='team' args={{ org: 'globex' }}>Globex</NavLink>
        <NavLink to='analytics' args={{ org: 'acme' }}>Analytics</NavLink>
        <NavLink to='settings' args={{ org: 'acme' }}>Settings</NavLink>
        <NavLink to='legacyDocs'>Old docs</NavLink>
      </nav>
      <div class='who'>
        <span class='badge' data-role={props.user?.role ?? 'none'}>
          {props.user ? `${props.user.name} (${props.user.role})` : 'Signed out'}
        </span>
        <button type='button' onClick={() => signIn(null)}>Out</button>
        <button type='button' onClick={() => signIn('member')}>Member</button>
        <button type='button' onClick={() => signIn('admin')}>Admin</button>
      </div>
    </header>
    <main class='body'>{props.children}</main>
  </div>
);
