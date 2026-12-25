import { href, update, useRouter, useView } from '@nav-router/react';

import { useCompact } from './compact.js';

// the filter lives in the url. the field shows the address the router is on its way to, so a letter never
// waits for the page
const FilterInput = () => {
  const filter = useRouter((router) => (router.pending ?? router.current)?.query.filter) ?? '';
  return <input value={filter} onChange={(event) => update({ filter: event.target.value })} />;
};

export const TeamOverviewPage = () => {
  const { data, params, query } = useView('roster');
  const shown = data.members.filter((member) => member.name.toLowerCase().includes(query.filter.toLowerCase()));
  return (
    <section className='page'>
      <h3>{params.tab[0].toUpperCase() + params.tab.slice(1)}</h3>
      <label>
        Filter <FilterInput />
      </label>
      <table className={useCompact() ? 'members compact' : 'members'}>
        <thead>
          <tr>
            <th>Name</th>
            <th>Role</th>
            <th>Access</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((member) => (
            <tr key={member.id}>
              <td>
                <a href={href('member', { org: member.org, id: member.id })}>{member.name}</a>
              </td>
              <td>{member.role}</td>
              <td>{member.access}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
};
