import { NavLink, useRouter, useView } from '@nav-router/react';
import { useState } from 'react';

export function AppLayout({ children }) {
  const isLoading = useRouter((router) => Boolean(router.pending));

  return (
    <>
      <nav className={isLoading ? 'menu is-loading' : 'menu'}>
        <NavLink to='home'>Home</NavLink>
        <NavLink to='team' args={{ org: 'acme' }}>Acme</NavLink>
        <NavLink to='team' args={{ org: 'globex' }}>Globex</NavLink>
      </nav>
      <main>{children}</main>
    </>
  );
}

// Stays on screen while you go from member to member, and keeps its state
export function TeamLayout({ children }) {
  const { params, data } = useView('team');
  const [showRoles, setShowRoles] = useState(false);

  return (
    <div className='team'>
      <aside>
        <h2>{data.team.name}</h2>
        <ul>
          {data.team.members.map((member) => (
            <li key={member.id}>
              <NavLink to='member' args={{ org: params.org, id: member.id }}>{member.name}</NavLink>
              {showRoles && <small>{member.role}</small>}
            </li>
          ))}
        </ul>
        <label>
          <input type='checkbox' checked={showRoles} onChange={(event) => setShowRoles(event.target.checked)} />
          Show roles
        </label>
      </aside>
      <section>{children}</section>
    </div>
  );
}
