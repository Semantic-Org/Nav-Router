import { NavLink, useView } from '@nav-router/react';

import { useCompact } from './compact.js';

export const TeamSidebar = () => {
  const { members } = useView('team').data;
  return (
    <div className={useCompact() ? 'side-card compact' : 'side-card'}>
      <h4>
        Members <span className='count'>{members.length}</span>
      </h4>
      <ul className='list'>
        {members.map((member) => (
          <li key={member.id}>
            <NavLink to='member' args={{ org: member.org, id: member.id }} className='item'>
              <span className='dot' data-access={member.access}></span>
              {member.name}
            </NavLink>
          </li>
        ))}
      </ul>
      <div className='filler'>
        {Array.from({ length: 30 }, (_, index) => <p key={index} className='muted'>Scroll line {index + 1}</p>)}
      </div>
    </div>
  );
};
