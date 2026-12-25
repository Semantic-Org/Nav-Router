import { navigate, useView } from '@nav-router/react';

import { signIn } from '../store.js';

export const SignInPage = () => {
  const { returnTo } = useView('signIn').query;
  // the user first, then the page: its guards see who signed in
  const enter = (role) => {
    signIn(role);
    navigate(returnTo ?? '/');
  };
  return (
    <section className='page'>
      <h1>Sign in</h1>
      <p>{returnTo ? `You will go back to ${returnTo}.` : 'You will go to the overview.'}</p>
      <button type='button' onClick={() => enter('member')}>Sign in as member</button>
      <button type='button' onClick={() => enter('admin')}>Sign in as admin</button>
    </section>
  );
};
