import { href } from '@nav-router/preact';

import { useConsole } from './root-layout.jsx';

export const HomePage = ({ data, user }) => {
  const { appName } = useConsole();
  return (
    <section class='page'>
      <h1>{appName} Overview</h1>
      <p>{data.memberCount} members across the company.</p>
      <p>Signed in as {user?.name ?? 'nobody'}.</p>
      <a href={href('team', { org: 'acme' })} class='btn'>Open Team Acme</a>
    </section>
  );
};
