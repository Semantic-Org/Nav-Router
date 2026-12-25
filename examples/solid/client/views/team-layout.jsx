import { href, isCurrent } from '@nav-router/solid';
import { createContext } from 'solid-js';

import { orgs } from '../store.js';

// what the team layout provides, read by any page or slot inside it
export const OrgContext = createContext();

const Tab = (props) => {
  const args = () => ({ org: props.org, ...props.args });
  return (
    <a href={href(props.route, args())} class='tab' aria-current={isCurrent(props.route, args()) ? 'page' : undefined}>
      {props.children}
    </a>
  );
};

export const TeamLayout = (props) => {
  const org = () => orgs[props.params.org];
  return (
    <OrgContext value={org}>
      <div class='team' data-org={props.params.org}>
        <div class='team-head'>
          <h2>
            {org().name} <small>{org().region}</small>
          </h2>
          <nav class='tabs' aria-label='Team'>
            <Tab org={props.params.org} route='team' args={{ tab: 'overview' }}>Overview</Tab>
            <Tab org={props.params.org} route='team' args={{ tab: 'members' }}>Members</Tab>
            <Tab org={props.params.org} route='team' args={{ tab: 'activity' }}>Activity</Tab>
            <Tab org={props.params.org} route='analytics'>Analytics</Tab>
            <Tab org={props.params.org} route='settings'>Settings</Tab>
            <Tab org={props.params.org} route='print'>Print</Tab>
          </nav>
        </div>
        <div class='team-body'>
          <aside id='sidebar-scroll' class='sidebar' tabindex='0'>
            {props.sidebar ?? <p class='muted fallback'>No sidebar on this page.</p>}
          </aside>
          <section class='content'>{props.children}</section>
        </div>
      </div>
    </OrgContext>
  );
};
