// a slot is given the page on screen, like a layout, so the trail is that page's titles
export const Breadcrumbs = ({ page }) => (
  <nav className='crumbs' aria-label='Breadcrumb'>{page.titles.toReversed().join(' / ')}</nav>
);
