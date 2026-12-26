<script>
  import { invalidate } from '@nav-router/svelte';

  import { follow } from './api.js';

  let { params, data } = $props();
  let saving = $state(false);

  async function onFollow() {
    saving = true;
    try {
      await follow(params.id);
      // loads this member again, and leaves the team alone
      await invalidate('member').finished.catch(() => {});
    }
    finally {
      saving = false;
    }
  }
</script>

<article>
  <h1>{data.member.name}</h1>
  <p>{data.member.role} at {data.team.name}</p>
  <button type="button" disabled={saving} onclick={onFollow}>Follow · {data.member.followers}</button>
</article>
