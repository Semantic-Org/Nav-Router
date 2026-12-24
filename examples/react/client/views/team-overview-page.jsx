import { update } from '@nav-router/react';
import { useEffect, useState } from 'react';

import { useCompact } from './compact.js';

// the filter lives in the url. the input shows each key at once, where the url follows a navigation
// later, and takes the url's filter whenever that moves: another team, a link, or back
const FilterInput = ({ filter }) => {
  const [typed, setTyped] = useState(filter);
  useEffect(() => setTyped(filter), [filter]);
  const type = (event) => {
    setTyped(event.target.value);
    update({ filter: event.target.value });
  };
  return <input value={typed} onChange={type} />;
};

export const TeamOverviewPage = ({ data, params, query }) => {
  const shown = data.members.filter((member) => member.name.toLowerCase().includes(query.filter.toLowerCase()));
  return (
    <section className='page'>
      <h3>{params.tab[0].toUpperCase() + params.tab.slice(1)}</h3>
      <label>
        Filter <FilterInput filter={query.filter} />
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
                <a href={`/team/${member.org}/m/${member.id}`}>{member.name}</a>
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
