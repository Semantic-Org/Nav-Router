<script>
  import { href, isActive } from '@nav-router/svelte';

  // Stays mounted while moving from member to member, keeping its $state
  let { params, data, children } = $props();
  let showRoles = $state(false);
</script>

<div class="team">
  <aside>
    <h2>{data.team.name}</h2>
    <ul>
      {#each data.team.members as member (member.id)}
        <li>
          <a
            href={href('member', { org: params.org, id: member.id })}
            aria-current={isActive('member', { org: params.org, id: member.id }) ? 'page' : undefined}
          >
            {member.name}
          </a>
          {#if showRoles}<small>{member.role}</small>{/if}
        </li>
      {/each}
    </ul>
    <label>
      <input type="checkbox" bind:checked={showRoles} />
      Show roles
    </label>
  </aside>
  <section>{@render children?.()}</section>
</div>
