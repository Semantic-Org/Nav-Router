<script>
  import { invalidate } from '@nav-router/svelte';

  import { follow } from './api.js';

  let { params, data } = $props();

  async function onFollow() {
    await follow(params.id);
    // loads this member again, and leaves the team alone
    invalidate('member');
  }
</script>

<article>
  <h1>{data.member.name}</h1>
  <p>{data.member.role} at {data.team.name}</p>
  <button type="button" onclick={onFollow}>Follow · {data.member.followers}</button>
</article>
