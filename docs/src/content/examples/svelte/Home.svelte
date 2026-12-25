<script>
  import { href } from '@nav-router/svelte';
</script>

<h1>Team directory</h1>
<!-- Plain <a> links navigate inside the app through the browser's Navigation API -->
<p>
  Pick a team above, or go straight to <a href={href('member', { org: 'acme', id: 'ada' })}>Ada</a>.
</p>
