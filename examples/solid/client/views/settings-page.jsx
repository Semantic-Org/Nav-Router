import { useContext } from 'solid-js';

import { OrgContext } from './team-layout.jsx';

export const SettingsPage = () => {
  const org = useContext(OrgContext);
  return (
    <section class='page'>
      <h3>Settings for {org().name}</h3>
      <p>Only an admin sees this. Sign out above and it leaves in place.</p>
      <label>
        Team name <input value={org().name} />
      </label>
    </section>
  );
};
