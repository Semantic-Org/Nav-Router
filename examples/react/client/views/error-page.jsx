import { reload } from '@nav-router/react';

export const ErrorPage = ({ page }) => (
  <section className='page status' data-status='error'>
    <h2>Something broke</h2>
    <p>{page.error?.message ?? 'Navigation failed'}</p>
    <button type='button' onClick={() => reload()}>Try again</button>
  </section>
);
