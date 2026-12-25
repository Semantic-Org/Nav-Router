// the titles of the page and of every section around it
export const Breadcrumbs = (props) => (
  <nav class='crumbs' aria-label='Breadcrumb'>{(props.page.titles ?? []).toReversed().join(' / ')}</nav>
);
