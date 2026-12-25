import { href, NavLink } from '@nav-router/react';

import { signIn, signOut } from '../store.js';

// the page is children and each named slot is a prop, undefined while no route fills it. a NavLink says
// when it leads to this page, or to the section this page is in
export const RootLayout = ({ children, breadcrumbs, user }) => (
  <div className='shell'>
    <header className='top'>
      <a href={href('home')} className='brand'>Acme Console</a>
      {breadcrumbs}
      <nav className='links' aria-label='Primary'>
        <NavLink to='home'>Overview</NavLink>
        <NavLink to='team' args={{ org: 'acme' }}>Acme</NavLink>
        <NavLink to='team' args={{ org: 'globex' }}>Globex</NavLink>
        <NavLink to='analytics' args={{ org: 'acme' }}>Analytics</NavLink>
        <NavLink to='settings' args={{ org: 'acme' }}>Settings</NavLink>
        <a href={href('legacyDocs')}>Old docs</a>
      </nav>
      <div className='who'>
        <span className='badge' data-role={user?.role ?? 'none'}>
          {user ? `${user.name} (${user.role})` : 'Signed out'}
        </span>
        <button type='button' onClick={signOut}>Out</button>
        <button type='button' onClick={() => signIn('member')}>Member</button>
        <button type='button' onClick={() => signIn('admin')}>Admin</button>
      </div>
    </header>
    <main className='body'>{children}</main>
  </div>
);
