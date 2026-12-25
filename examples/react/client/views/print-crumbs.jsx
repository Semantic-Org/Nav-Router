import { useView } from '@nav-router/react';

// the print page's own trail, in the slot the root's layout has, across the team's layout
export const PrintCrumbs = () => (
  <nav className='crumbs print-crumbs' aria-label='Breadcrumb'>Print view of {useView('print').params.org}</nav>
);
