import { useRouter } from '@nav-router/react';

// a slot the root declares is rendered again only when the root is, so the trail reads the page's
// titles from the router, which tells it when they change
export const Breadcrumbs = () => {
  const titles = useRouter((router) => router.page.titles);
  return <nav className='crumbs' aria-label='Breadcrumb'>{titles.toReversed().join(' / ')}</nav>;
};
