// a kept slot is told of every page through its props
export const Breadcrumbs = ({ page }) => (
  <nav class='crumbs' aria-label='Breadcrumb'>{(page?.titles ?? []).toReversed().join(' / ')}</nav>
);
