import { NavLink, useView } from '@nav-router/react';
import { useState } from 'react';

import { orgs } from '../store.js';
import { Compact } from './compact.js';

// the layout's own state lasts as long as the team is on the page, and what it provides reaches
// the sidebar and the page
export const TeamLayout = ({ children, sidebar }) => {
  const { org } = useView('team').params;
  const [compact, setCompact] = useState(false);
  return (
    <Compact value={compact}>
      <div className='team' data-org={org}>
        <div className='team-head'>
          <h2>
            {orgs[org]?.name ?? org} <small>{orgs[org]?.region ?? ''}</small>
          </h2>
          <nav className='tabs' aria-label='Team'>
            <NavLink to='roster' args={{ org, tab: 'overview' }}>Overview</NavLink>
            <NavLink to='roster' args={{ org, tab: 'members' }}>Members</NavLink>
            <NavLink to='roster' args={{ org, tab: 'activity' }}>Activity</NavLink>
            <NavLink to='analytics' args={{ org }}>Analytics</NavLink>
            <NavLink to='billing' args={{ org }}>Billing</NavLink>
            <NavLink to='settings' args={{ org }}>Settings</NavLink>
            <NavLink to='print' args={{ org }}>Print</NavLink>
          </nav>
          <button type='button' aria-pressed={compact} onClick={() => setCompact(!compact)}>Compact</button>
        </div>
        <div className='team-body'>
          <aside id='sidebar-scroll' className='sidebar' tabIndex='0'>
            {sidebar ?? <p className='muted fallback'>No sidebar on this page.</p>}
          </aside>
          <section className='content'>{children}</section>
        </div>
      </div>
    </Compact>
  );
};
