import { href, isActive, isCurrent } from '@nav-router/solid';
import { createSignal, For, Show } from 'solid-js';

// aria-current is 'page' on the link's own page, and 'true' on the pages inside its section
const NavLink = (props) => {
  const current = () => (isCurrent(props.to, props.args) ? 'page' : isActive(props.to, props.args) && 'true');
  return <a href={href(props.to, props.args)} aria-current={current() || undefined}>{props.children}</a>;
};

export const AppLayout = (props) => (
  <>
    <nav class='menu'>
      <NavLink to='home'>Home</NavLink>
      <NavLink to='team' args={{ org: 'acme' }}>Acme</NavLink>
      <NavLink to='team' args={{ org: 'globex' }}>Globex</NavLink>
    </nav>
    <main>{props.children}</main>
  </>
);

// Stays on screen while you go from member to member, and keeps its signals
export const TeamLayout = (props) => {
  const [showRoles, setShowRoles] = createSignal(false);

  return (
    <div class='team'>
      <aside>
        <h2>{props.data.team.name}</h2>
        <ul>
          <For each={props.data.team.members}>
            {(member) => (
              <li>
                <NavLink to='member' args={{ org: member.org, id: member.id }}>{member.name}</NavLink>
                <Show when={showRoles()}>
                  <small>{member.role}</small>
                </Show>
              </li>
            )}
          </For>
        </ul>
        <label>
          <input type='checkbox' checked={showRoles()} onChange={(event) => setShowRoles(event.target.checked)} />
          Show roles
        </label>
      </aside>
      <section>{props.children}</section>
    </div>
  );
};
