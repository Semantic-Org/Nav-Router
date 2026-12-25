import { href, isActive, isCurrent } from '@nav-router/preact/signals';
import { useSignal } from '@preact/signals';

function NavLink({ to, args, exact, children }) {
  const current = isCurrent(to, args)
    ? 'page'
    : !exact && isActive(to, args)
    ? 'true'
    : undefined;
  return (
    <a href={href(to, args)} aria-current={current}>
      {children}
    </a>
  );
}

export function AppLayout({ children }) {
  return (
    <>
      <nav class='menu'>
        <NavLink to='home' exact>Home</NavLink>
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
