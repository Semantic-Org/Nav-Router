import { NavLink } from '@nav-router/preact';

import { orgs } from '../store.js';

export const TeamLayout = ({ params, sidebar, children }) => {
  const { org } = params;
  return (
    <div class='team' data-org={org}>
      <div class='team-head'>
        <h2>
          {orgs[org]?.name ?? org} <small>{orgs[org]?.region ?? ''}</small>
        </h2>
        <nav class='tabs' aria-label='Team'>
          <NavLink to='team' args={{ org, tab: 'overview' }} class='tab'>Overview</NavLink>
          <NavLink to='team' args={{ org, tab: 'members' }} class='tab'>Members</NavLink>
          <NavLink to='team' args={{ org, tab: 'activity' }} class='tab'>Activity</NavLink>
          <NavLink to='analytics' args={{ org }} class='tab'>Analytics</NavLink>
          <NavLink to='settings' args={{ org }} class='tab'>Settings</NavLink>
          <NavLink to='print' args={{ org }} class='tab'>Print</NavLink>
        </nav>
      </div>
      <div class='team-body'>
        <aside id='sidebar-scroll' class='sidebar' tabIndex={0}>
          {sidebar ?? <p class='muted fallback'>No sidebar on this page.</p>}
        </aside>
        <section class='content'>
          {children}
        </section>
      </div>
    </div>
  );
};
