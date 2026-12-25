<!-- the view's root changes with the query: an article for the profile, a list for the activity -->
<script>
  import { href, NavLink } from '@nav-router/svelte';

  import { removeMember, renameMember } from '../store.svelte.js';

  let { data, params, query } = $props();
</script>

{#if query.section === 'activity'}
  <ul class="page activity">
    <li>{data.member.name} pushed three commits</li>
    <li>Reviewed two pull requests</li>
    <li>
      <a href={href('member', { org: params.org, id: params.id })}>Back to profile</a>
    </li>
  </ul>
{:else}
  <article class="page member">
    <h3>{data.member.name}</h3>
    <p class="muted">{data.member.role} · {data.member.org}</p>
    <label>
      Name
      <input value={data.member.name} oninput={(event) => renameMember(params.id, event.target.value)} />
    </label>
    <nav class="sub">
      <NavLink to="member" args={{ org: params.org, id: params.id, section: 'profile' }}>Profile</NavLink>
      <NavLink to="member" args={{ org: params.org, id: params.id, section: 'activity' }}>Activity</NavLink>
    </nav>
    <button type="button" class="danger" onclick={() => removeMember(params.id)}>
      Remove {data.member.name}
    </button>
  </article>
{/if}
