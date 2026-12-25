import { href } from '@nav-router/solid';

export const HomePage = (props) => (
  <section class='page'>
    <h1>Overview</h1>
    <p>{props.data.memberCount} members across the company.</p>
    <p>Signed in as {props.user?.name ?? 'nobody'}.</p>
    <a href={href('team', { org: 'acme' })} class='btn'>Open Team Acme</a>
  </section>
);
