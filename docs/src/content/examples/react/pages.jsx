import { href, invalidate, useView } from '@nav-router/react';

import { follow } from './api.js';

export function Home() {
  return (
    <>
      <h1>Team directory</h1>
      <p>
        {/* Plain <a> links navigate inside the app through the browser's Navigation API */}
        Pick a team above, or go straight to <a href={href('member', { org: 'acme', id: 'ada' })}>Ada</a>.
      </p>
    </>
  );
}

export function TeamHome() {
  const { data } = useView('team');
  return <p>{data.team.members.length} people. Pick one.</p>;
}

export function Member() {
  const { data } = useView('member');
  return (
    <article>
      <h1>{data.member.name}</h1>
      <p>{data.member.role} at {data.team.name}</p>
      <FollowButton />
    </article>
  );
}

// Any component below a page can ask what the page knows
function FollowButton() {
  const { params, data } = useView('member');

  async function onClick() {
    await follow(params.id);
    // loads this member again, and leaves the team alone
    invalidate('member');
  }

  return <button type='button' onClick={onClick}>Follow · {data.member.followers}</button>;
}

export const Loading = () => <p className='muted'>Loading…</p>;

export const NotFound = () => <p>Page not found.</p>;
