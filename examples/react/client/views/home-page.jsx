import { href, useView } from '@nav-router/react';

export const HomePage = () => {
  const { data, user } = useView('home');
  return (
    <section className='page'>
      <h1>Overview</h1>
      <p>{data.memberCount} members across the company.</p>
      <p>Signed in as {user?.name ?? 'nobody'}.</p>
      <a href={href('team', { org: 'acme' })} className='btn'>Open Team Acme</a>
    </section>
  );
};
