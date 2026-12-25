<!-- page updates on every navigation, so a slot declared on the root layout stays current -->
<script>
  let { page } = $props();
</script>

<nav class="crumbs" aria-label="Breadcrumb">{(page.titles ?? []).toReversed().join(' / ')}</nav>
