import { NavLink, useRouter } from '@nav-router/preact/signals';
import { useSignal } from '@preact/signals';

export function AppLayout({ children }) {
  const isLoading = useRouter((router) => Boolean(router.pending));

  return (
    <>
      <nav class={isLoading ? 'menu is-loading' : 'menu'}>
        <NavLink to='home'>Home</NavLink>
        <NavLink to='team' args={{ org: 'acme' }}>Acme</NavLink>
        <NavLink to='team' args={{ org: 'globex' }}>Globex</NavLink>
      </nav>
      <main>{children}</main>
    </>
  );
}

// Stays mounted while you move from member to member or team to team, keeping its signal state
export function TeamLayout({ params, data, children }) {
  const showRoles = useSignal(false);

  return (
    <div class='team'>
      <aside>
        <h2>{data.team.name}</h2>
        <ul>
          {data.team.members.map((member) => (
            <li key={member.id}>
              <NavLink to='member' args={{ org: params.org, id: member.id }}>{member.name}</NavLink>
              {showRoles.value && <small>{member.role}</small>}
            </li>
          ))}
        </ul>
        <label>
          <input
            type='checkbox'
            checked={showRoles.value}
            onChange={(event) => (showRoles.value = event.currentTarget.checked)}
          />
          Show roles
        </label>
      </aside>
      <section>{children}</section>
    </div>
  );
}
