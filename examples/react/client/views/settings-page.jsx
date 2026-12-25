import { useView } from '@nav-router/react';

export const SettingsPage = () => {
  const { org } = useView('settings').params;
  return (
    <section className='page'>
      <h3>Settings for {org}</h3>
      <p>Only an admin sees this. Sign out above and you are sent to sign in.</p>
      <label>
        Team name <input defaultValue={org} />
      </label>
    </section>
  );
};
