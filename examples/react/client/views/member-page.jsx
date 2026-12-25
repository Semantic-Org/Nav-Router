import { NavLink, useView } from '@nav-router/react';

const Profile = () => {
  const { data } = useView('member');
  return (
    <article className='member'>
      <h3>{data.member.name}</h3>
      <p className='muted'>{data.member.role} · {data.member.org}</p>
    </article>
  );
};

const Activity = () => {
  const { data } = useView('member');
  return (
    <ul className='activity'>
      <li>{data.member.name} pushed three commits</li>
      <li>Reviewed two pull requests</li>
    </ul>
  );
};

// the section is in the query, so each has a link of its own. the parts ask for the member themselves
export const MemberPage = () => {
  const { params, query } = useView('member');
  return (
    <section className='page'>
      <nav className='sub' aria-label='Member'>
        <NavLink to='member' args={{ ...params, section: 'profile' }}>Profile</NavLink>
        <NavLink to='member' args={{ ...params, section: 'activity' }}>Activity</NavLink>
      </nav>
      {query.section === 'activity' ? <Activity /> : <Profile />}
    </section>
  );
};
