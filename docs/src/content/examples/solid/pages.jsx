import { href, invalidate } from '@nav-router/solid';

import { follow } from './api.js';

export const Home = () => (
  <>
    <h1>Team directory</h1>
    <p>
      {/* Plain <a> links navigate inside the app through the browser's Navigation API */}
      Pick a team above, or go straight to <a href={href('member', { org: 'acme', id: 'ada' })}>Ada</a>.
    </p>
  </>
);

export const TeamHome = (props) => <p>{props.data.team.members.length} people. Pick one.</p>;

// Runs once. Going to another member changes props, and only the text that reads them
export const Member = (props) => (
  <article>
    <h1>{props.data.member.name}</h1>
    <p>{props.data.member.role} at {props.data.team.name}</p>
    <FollowButton member={props.data.member} />
  </article>
);

const FollowButton = (props) => {
  const save = async () => {
    await follow(props.member.id);
    // loads this member again, and leaves the team alone
    invalidate('member');
  };

  return <button type='button' onClick={save}>Follow · {props.member.followers}</button>;
};

export const Loading = () => <p class='muted'>Loading…</p>;

export const NotFound = () => <p>Page not found.</p>;
