import { href, isCurrent, useRouter } from '@nav-router/react';
import { useState } from 'react';

import { orgs } from '../store.js';
import { Compact } from './compact.js';

// the layout stands while its tabs change beneath it, so each tab reads the router for itself
const Tab = ({ route, args, children }) => {
  const current = useRouter(() => isCurrent(route, args));
  return <a href={href(route, args)} className='tab' aria-current={current ? 'page' : undefined}>{children}</a>;
};

// the layout's own state lasts as long as the team is on the page, and what it provides reaches
// the sidebar and the page
export const TeamLayout = ({ children, sidebar, params }) => {
  const { org } = params;
  const [compact, setCompact] = useState(false);
  return (
    <Compact value={compact}>
      <div className='team' data-org={org}>
        <div className='team-head'>
          <h2>
            {orgs[org]?.name ?? org} <small>{orgs[org]?.region ?? ''}</small>
          </h2>
          <nav className='tabs' aria-label='Team'>
            <Tab route='team' args={{ org, tab: 'overview' }}>Overview</Tab>
            <Tab route='team' args={{ org, tab: 'members' }}>Members</Tab>
            <Tab route='team' args={{ org, tab: 'activity' }}>Activity</Tab>
            <Tab route='analytics' args={{ org }}>Analytics</Tab>
            <Tab route='billing' args={{ org }}>Billing</Tab>
            <Tab route='settings' args={{ org }}>Settings</Tab>
            <Tab route='print' args={{ org }}>Print</Tab>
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
