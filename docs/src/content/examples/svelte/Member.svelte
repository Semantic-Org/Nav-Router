<script>
  import { invalidate } from '@nav-router/svelte';

  import { follow } from './api.js';

  let { params, data } = $props();
  let savingId = $state(null);

  async function onFollow() {
    const id = params.id;
    savingId = id;
    try {
      await follow(id);
      // reloads only this member route and leaves the team sidebar untouched
      await invalidate('member')?.finished;
    }
    finally {
      if (savingId === id) {
        savingId = null;
      }
    }
  }
</script>

<article>
  <h1>{data.member.name}</h1>
  <p>{data.member.role} at {data.team.name}</p>
  <button type="button" disabled={savingId === params.id} onclick={onFollow}>
    Follow · {data.member.followers}
  </button>
</article>
