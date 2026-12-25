import { href, invalidate } from '@nav-router/preact/signals';
import { useSignal } from '@preact/signals';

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

export function TeamHome({ data }) {
  return <p>{data.team.members.length} people. Pick one.</p>;
}

export function Member({ params, data }) {
  return (
    <article>
      <h1>{data.member.name}</h1>
      <p>{data.member.role} at {data.team.name}</p>
      <FollowButton id={params.id} followers={data.member.followers} />
    </article>
  );
}

function FollowButton({ id, followers }) {
  const savingId = useSignal(null);

  async function onClick() {
    savingId.value = id;
    try {
      await follow(id);
      // reloads this member alone and keeps TeamLayout's data untouched
      await invalidate('member')?.finished;
    }
    finally {
      if (savingId.value === id) {
        savingId.value = null;
      }
    }
  }

  return (
    <button type='button' disabled={savingId.value === id} onClick={onClick}>
      Follow · {followers}
    </button>
  );
}

export const Loading = () => <p class='muted'>Loading…</p>;

export const NotFound = () => <p>Page not found.</p>;
